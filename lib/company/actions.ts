"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/db";
import { parseCommercial } from "./commercial";
import { validColor } from "./brand";
import { logoUrl, optimizeLogo } from "./logo";
import { readField } from "@/lib/forms";
import { Role } from "@/lib/generated/prisma/client";

const MAX_NAME = 120;
const MAX_LINE = 160;

export type CompanyState = { error: string } | { ok: true; logo?: string | null } | null;

/**
 * Datos de la empresa que aparecen en el albarán.
 *
 * Solo el administrador: es la identidad fiscal con la que se emiten los
 * documentos.
 */
export async function updateCompany(
  _previousState: CompanyState,
  formData: FormData,
): Promise<CompanyState> {
  const auth = await requireRole(Role.ADMIN);

  const name = readField(formData, "name");
  const cif = readField(formData, "cif");
  const address = readField(formData, "address");
  const phone = readField(formData, "phone");

  if (!name || name.length < 2) {
    return { error: "El nombre de la empresa es obligatorio." };
  }

  if (name.length > MAX_NAME) {
    return { error: `El nombre no puede pasar de ${MAX_NAME} caracteres.` };
  }

  if (address.length > MAX_LINE) {
    return { error: `La dirección no puede pasar de ${MAX_LINE} caracteres.` };
  }

  let commercial;
  if (formData.has("commercial")) {
    const field = (key: string) => readField(formData, key);
    const defaults = parseCommercial({
      validityDays: field("validityDays"), payment: field("payment"),
      warranty: field("warranty"), thanks: field("thanks"), footer: field("footer"),
    });
    if (!defaults) return { error: "Revisa los días de validez y la longitud de los textos comerciales." };
    commercial = { upsert: { create: defaults, update: defaults } };
  }

  let logo: Uint8Array<ArrayBuffer> | null | undefined;
  const appearance = formData.get("appearance");
  if (appearance !== null && appearance !== "company" && appearance !== "signajob") {
    return { error: "Elige la apariencia de la aplicación." };
  }
  const theme = appearance === null ? {} : { useInApp: appearance === "company" };
  let brand;
  if (formData.has("brand")) {
    const primary = readField(formData, "primary").toUpperCase();
    const secondary = readField(formData, "secondary").toUpperCase();
    if (!validColor(primary) || !validColor(secondary)) {
      return { error: "Revisa los dos colores de marca." };
    }
    const file = formData.get("logo");
    if (file !== null) {
      if (typeof file === "string" || formData.has("removeLogo")) return { error: "Logotipo no válido." };
      logo = await optimizeLogo(file);
      if (!logo) return { error: "No se pudo procesar el logotipo. Usa una imagen PNG, JPEG o WebP más pequeña." };
    } else if (formData.get("removeLogo") === "yes") {
      logo = null;
    }
    const changes = { primary, secondary, ...theme, ...(logo !== undefined ? { logo } : {}) };
    brand = { upsert: { create: changes, update: changes } };
  } else if (appearance !== null) {
    // Cambiar solo el modo no crea una marca documental ni reescribe los colores.
    brand = { update: theme };
  }

  await getPrisma().company.update({
    where: { id: auth.company.id },
    data: {
      ...(commercial ? { commercial } : {}),
      ...(brand ? { brand } : {}),
      name,
      cif: cif || null,
      address: address || null,
      phone: phone || null,
    },
  });

  if (brand || auth.company.name !== name) revalidatePath("/(app)", "layout");
  revalidatePath("/mas/empresa");
  revalidatePath("/mas");
  if (commercial) revalidatePath("/presupuestos/nuevo");
  revalidatePath("/panel");

  return logo === undefined ? { ok: true } : { ok: true, logo: logo ? logoUrl(logo) : null };
}
