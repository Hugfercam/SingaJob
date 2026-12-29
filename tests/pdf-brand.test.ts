import sharp from "sharp";
import { expect, it, vi } from "vitest";
import { documentTheme } from "@/lib/pdf/brand";
import { buildQuote } from "@/lib/pdf/quote-build";
import { buildAlbaran } from "@/lib/pdf/build";
import { renderAlbaran, renderQuote } from "@/lib/pdf/render";

const db = vi.hoisted(() => ({
  quote: { findFirst: vi.fn() },
  workOrder: { findFirst: vi.fn() },
  workOrderLine: { findMany: vi.fn().mockResolvedValue([]) },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => db }));

it("mantiene los colores originales sin marca y evita texto claro sobre papel", () => {
  for (const original of ["#002C69", "#14532D"]) {
    expect(documentTheme(null, original)).toMatchObject({
      custom: false, heading: original, accent: original, logo: null,
      fill: { backgroundColor: original, color: "#FFFFFF" },
    });
  }
  const light = { primary: "#FFFBE3", secondary: "#AD1F57", logo: Uint8Array.of(1,2,3) };
  expect(documentTheme(light, "#002C69")).toMatchObject({
    custom: true, heading: "#1C2534", accent: "#AD1F57", logo: null,
    fill: { color: "#000000", backgroundColor: light.primary },
  });
  expect(documentTheme({ ...light, primary: "red" }, "#002C69").custom).toBe(false);
});

it("usa la marca del emisor en cada PDF sin compartir imágenes entre empresas", async () => {
  const logo = await sharp({ create: { width: 110, height: 45, channels: 4, background: "#AABBCC" } })
    .png().toBuffer();
  const brand = { primary: "#123456", secondary: "#FFAA00", logo: Uint8Array.from(logo) };
  const shared = { id: "doc", client: { name: "Prueba" }, createdAt: new Date(), title: "Reforma" };
  db.quote.findFirst.mockResolvedValue({
    ...shared, company: { name: "Taller A", brand }, number: "P-01", taxRate: 21, lines: [],
  });
  db.workOrder.findFirst.mockResolvedValue({
    ...shared, company: { name: "Taller B", brand: null }, fieldsSnapshot: [], attachments: [],
  });
  const quote = await buildQuote({ companyId: "a", quoteId: "doc" });
  const part = await buildAlbaran({ companyId: "b", workOrderId: "doc", viewer: { role: "ADMIN", userId: "b1" } });
  for (const [model, companyId] of [[db.quote, "a"], [db.workOrder, "b"]] as const) {
    expect(model.findFirst.mock.calls[0][0]).toMatchObject({
      where: expect.objectContaining({ companyId, id: "doc", client: { companyId } }),
      select: { company: { select: { brand: { select: { primary: true, secondary: true, logo: true } } } } },
    });
  }
  expect(quote?.data.brand).toEqual(brand);
  expect(part?.data.brand).toBeNull();
  const results = await Promise.all([
    renderQuote(quote!.data), renderAlbaran(part!.data),
    renderAlbaran({ ...part!.data, brand }), renderQuote({ ...quote!.data, brand: null }),
  ]);
  expect(results.map(pdf => pdf.toString("latin1").includes("/Subtype /Image"))).toEqual([true, false, true, false]);
});
