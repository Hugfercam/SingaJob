import { expect, it } from "vitest";
import { renderAlbaran, renderQuote } from "@/lib/pdf/render";

const day = new Date("2026-11-15T12:00:00Z");
const base = {
  companyName: "Taller de ejemplo", companyCif: null, companyPhone: null, companyAddress: null,
  clientName: "Cliente de ejemplo", clientAddress: null, projectName: null,
  title: "Instalación de grifería", generatedAt: day,
};

function pages(pdf: Buffer) {
  const contents = pdf.toString("latin1");
  expect(contents.startsWith("%PDF-")).toBe(true);
  return contents.match(/\/Type\s*\/Page\b/g)?.length ?? 0;
}

it("genera un albarán de una página sin fotos, ubicación ni firmas", async () => {
  const pdf = await renderAlbaran({
    ...base, documentDate: day, clientPhone: null, technicianName: null,
    createdAt: day, completedAt: day, startedAt: null, coordinates: [],
    fields: [{ label: "Revisión", value: "", items: [{ label: "Conexiones", done: true }] }],
    lines: [], linesTotal: null, photos: [], signatures: [],
  });
  expect(pages(pdf)).toBe(1);
});

it("pagina presupuestos con muchas líneas y sin fecha de validez", async () => {
  const pdf = await renderQuote({
    ...base, number: "2026-024", date: day, validUntil: null, clientNif: null,
    notes: null, terms: null, subtotal: "60,00 €", taxRate: 21, tax: "12,60 €", total: "72,60 €",
    lines: Array.from({ length: 60 }, (_, i) => ({
      description: `Pieza ${i + 1}`, kind: "Material", quantity: "1", unitPrice: "1,00 €", total: "1,00 €",
    })),
  });
  expect(pages(pdf)).toBeGreaterThan(1);
});
