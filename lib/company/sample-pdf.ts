"use server";

import sharp from "sharp";
import { requireRole } from "@/lib/auth/guards";
import { Role } from "@/lib/generated/prisma/client";
import { readField } from "@/lib/forms";
import { renderAlbaran, renderQuote } from "@/lib/pdf/render";
import { validColor } from "./brand";
import { commercialDraft, parseCommercial } from "./commercial";
import { optimizeLogo } from "./logo";
import { sampleDate, sampleDocument, sampleSignatures } from "./sample";

// Solo se procesa el borrador recibido. No se consultan clientes ni partes.
export async function samplePdf(form: FormData) {
  await requireRole(Role.ADMIN);
  const field = (key: string) => readField(form, key);
  const kind = field("kind");
  const company = { name: field("name"), cif: field("cif"), phone: field("phone"), address: field("address") };
  if ((kind !== "quote" && kind !== "order") || company.name.length > 120 || company.cif.length > 20 ||
      company.phone.length > 30 || company.address.length > 160) return { error: "Revisa los datos de empresa." };

  const settings = parseCommercial({
    validityDays: field("validityDays"), payment: field("payment"), warranty: field("warranty"),
    thanks: field("thanks"), footer: field("footer"),
  });
  if (!settings) return { error: "Revisa la validez y los textos de Condiciones." };
  let brand = null;
  if (form.has("primary") || form.has("secondary") || form.has("logo")) {
    const primary = field("primary");
    const secondary = field("secondary");
    if (!validColor(primary) || !validColor(secondary)) return { error: "Revisa los colores de Marca." };
    const file = form.get("logo");
    const logo = file && typeof file !== "string" ? await optimizeLogo(file) : null;
    if (file !== null && !logo) return { error: "No se pudo procesar el logotipo. Prueba otra imagen." };
    brand = { primary, secondary, logo };
  }
  const data = { ...sampleDocument(company, commercialDraft(settings)), brand };
  if (kind === "quote") return { bytes: Uint8Array.from(await renderQuote(data)) };

  // Los trazos son fijos y nunca proceden del usuario.
  const signatures = await Promise.all(sampleSignatures.map(async ({ label, path }) => ({
    id: label, label, name: "Firma simulada", date: sampleDate,
    bytes: await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="210" height="70"><path d="${path}" fill="none" stroke="#25354C" stroke-width="2"/></svg>`)).png().toBuffer(),
  })));
  return { bytes: Uint8Array.from(await renderAlbaran({ ...data, photos: [], signatures })) };
}
