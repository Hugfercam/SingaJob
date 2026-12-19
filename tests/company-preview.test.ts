import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { beforeEach, expect, it, vi } from "vitest";
import { SampleEmail, SampleSheet } from "@/components/company/sample-sheet";
import { emptyCommercial } from "@/lib/company/commercial";
import { sampleDocument } from "@/lib/company/sample";
import { samplePdf } from "@/lib/company/sample-pdf";

const auth = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/guards", () => ({ requireRole: auth }));
vi.mock("@/lib/db", () => ({ getPrisma: () => { throw new Error("Acceso inesperado"); } }));
vi.mock("@/lib/email/client", () => ({ sendEmail: () => { throw new Error("Envío inesperado"); } }));

const company = { name: "Taller de ejemplo", address: "", phone: "", cif: "" };
const draft = { ...emptyCommercial, validityDays: "30", payment: "Transferencia", thanks: "Gracias por elegirnos" };
const data = sampleDocument(company, draft);
const brand = { primary: "#174B3E", secondary: "#A2C96F", logo: "data:image/png;base64,AQID" };

function form(kind: string) {
  const values = new FormData();
  for (const [k,v] of Object.entries({ ...company, ...draft, kind, primary: brand.primary, secondary: brand.secondary })) {
    values.set(k, v);
  }
  return values;
}

beforeEach(() => auth.mockReset());

it("muestra la edición local sin mezclar condiciones y firmas", () => {
  const sheet = (quote: boolean) => renderToStaticMarkup(createElement(SampleSheet, { data, quote, brand }));
  expect(sheet(true)).toContain("Transferencia");
  expect(sheet(true)).toContain("605,00 €");
  expect(sheet(false)).not.toContain("Transferencia");
  expect(sheet(false).match(/Firma simulada/g)).toHaveLength(2);
  expect(data.validUntil?.toISOString().slice(0, 10)).toBe("2027-01-16");
});

it("aísla el HTML, conserva el logo local y no carga imágenes remotas", () => {
  const email = (quote: boolean, logo: string) => renderToStaticMarkup(createElement(SampleEmail, {
    data, quote, brand: { ...brand, logo },
  }));
  expect(email(true, brand.logo)).toContain('sandbox=""');
  expect(email(true, brand.logo)).toContain(brand.logo);
  expect(email(true, brand.logo)).toContain("605,00 €");
  expect(email(false, brand.logo)).toContain("Albarán de trabajo");
  expect(email(false, "https://example.org/logo.png")).not.toContain("example.org");
  expect(email(false, brand.logo)).not.toContain("cid:");
});

it("comprueba administración antes de procesar los datos", async () => {
  auth.mockRejectedValueOnce(new Error("denegado"));
  await expect(samplePdf(form("order"))).rejects.toThrow("denegado");
  expect(auth).toHaveBeenCalledWith("ADMIN");
});

it("rechaza datos fuera de los límites de empresa e imágenes falsas", async () => {
  for (const [key, value] of [["kind","otro"],["validityDays","366"],["primary","red"],["phone","0".repeat(31)]]) {
    const input = form("quote");
    input.set(key, value);
    expect(await samplePdf(input)).toHaveProperty("error");
  }
  const input = form("order");
  input.set("logo", new File(["falso"], "logo.png", { type: "image/png" }));
  expect(await samplePdf(input)).toHaveProperty("error");
});

it.each(["order","quote"])("genera el PDF %s con el logo local, sin consultar clientes ni partes", async kind => {
  const input = form(kind);
  const bytes = await sharp({create:{width:80,height:40,channels:3,background:"#123456"}}).png().toBuffer();
  input.set("logo", new File([Uint8Array.from(bytes)], "logo.png", { type:"image/png" }));
  const result = await samplePdf(input);
  const source = Buffer.from(result.bytes!).toString("latin1");
  expect(source.startsWith("%PDF-")).toBe(true);
  expect(source.match(/\/Subtype \/Image/g)?.length).toBeGreaterThanOrEqual(kind === "order" ? 3 : 1);
});
