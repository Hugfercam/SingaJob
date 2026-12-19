import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import PipelinePage from "@/app/(app)/clientes/comercial/embudo/page";
import { saveDeal } from "@/lib/clients/deals";
import { groupDeals, type Deal } from "@/lib/clients/pipeline";

const mocks = vi.hoisted(() => ({
  role: vi.fn(), client: { findFirst: vi.fn(), findMany: vi.fn() },
  quote: { findFirst: vi.fn(), findMany: vi.fn() },
  opportunity: { create: vi.fn(), updateMany: vi.fn(), findMany: vi.fn() },
}));
vi.mock("@/lib/auth/guards", () => ({ requireRole: mocks.role }));
vi.mock("@/lib/db", () => ({ getPrisma: () => mocks, isUniqueViolation: (e: { code: string }) => e.code === "P2002" }));
vi.mock("@/lib/generated/prisma/client", () => ({ Role: { ADMIN: "ADMIN", MANAGER: "MANAGER" } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const deal: Deal = { id: "00000000-0000-4000-8000-000000000001", version: 0, clientId: "c", quoteId: null,
  estimateCents: 85000, title: "Reforma", stage: "POTENTIAL" };
const clients = [{ id: "c", name: "Olivo" }];
const quote = { id: "q", clientId: "c", title: "Cocina", number: "2026-001" };

function form(fields: Record<string, string> = {}) {
  const data = new FormData();
  const values = { companyId: "otra", clientId: "c", id: deal.id, version: "0", stage: "POTENTIAL",
    operation: "create", title: deal.title, estimate: "850,00", ...fields };
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.role.mockResolvedValue({ company: { id: "demo" } });
  mocks.client.findFirst.mockResolvedValue({ id: "c" });
  mocks.quote.findFirst.mockResolvedValue({ id: "q" });
  mocks.opportunity.updateMany.mockResolvedValue({ count: 1 });
});

it("muestra seis etapas con el total propio del presupuesto y los datos de la empresa", async () => {
  mocks.client.findMany.mockResolvedValue(clients);
  mocks.quote.findMany.mockResolvedValue([{ ...quote, taxRate: 10, lines: [{ quantity: 2, unitPriceCents: 10000 }] }]);
  mocks.opportunity.findMany.mockResolvedValue([{ ...deal, quoteId: "q" }]);
  const html = renderToStaticMarkup(await PipelinePage());
  expect(mocks.role).toHaveBeenCalledWith("ADMIN", "MANAGER");
  for (const model of [mocks.client, mocks.quote, mocks.opportunity]) {
    expect(model.findMany.mock.calls[0][0].where).toEqual({ companyId: "demo" });
  }
  expect(html).toContain("220,00");
  expect(html).not.toContain("850,00");
  expect(html).toContain("/presupuestos/q");
  expect(html).toContain("/clientes/c");
  expect(html).toContain("Negociación");
});

it("separa cierres, permite varias oportunidades y distingue cero de sin estimar", () => {
  const groups = groupDeals({ clients, quotes: [{ ...quote, totalCents: 0 }], deals: [
    deal, { ...deal, id: "b", quoteId: "q" }, { ...deal, id: "c", estimateCents: null },
    { ...deal, id: "d", stage: "WON" }, { ...deal, id: "e", stage: "LOST" },
  ] });
  expect(groups).toHaveLength(6);
  expect(groups[0].cards.map(c => c.cents)).toEqual([85000, 0, null]);
  expect(groups.filter(g => g.open).reduce((n, g) => n + g.total, 0)).toBe(85000);
});

it("crea con el ámbito de sesión y protege los reintentos", async () => {
  expect(await saveDeal(form())).toEqual({ ok: true });
  expect(mocks.role).toHaveBeenCalledWith("ADMIN", "MANAGER");
  expect(mocks.client.findFirst.mock.calls[0][0].where).toEqual({ companyId: "demo", id: "c" });
  expect(mocks.opportunity.create.mock.calls[0][0].data).toMatchObject({ companyId: "demo", estimateCents: 85000, id: deal.id });
  mocks.opportunity.create.mockRejectedValueOnce({ code: "P2002" });
  expect(await saveDeal(form())).toHaveProperty("error");
});

it("no acepta un presupuesto ajeno al cliente ni un cliente inexistente", async () => {
  mocks.quote.findFirst.mockResolvedValueOnce(null);
  mocks.client.findFirst.mockResolvedValueOnce(null);
  expect(await saveDeal(form({ quoteId: "q" }))).toHaveProperty("error");
  expect(mocks.quote.findFirst.mock.calls[0][0].where).toEqual({ companyId: "demo", clientId: "c", id: "q" });
  expect(await saveDeal(form())).toHaveProperty("error");
  expect(mocks.opportunity.create).not.toHaveBeenCalled();
});

it("al mover solo cambia la etapa y rechaza versiones antiguas", async () => {
  const data = form({ operation: "move", stage: "WON", version: "2", title: "ignorar" });
  await saveDeal(data);
  expect(mocks.opportunity.updateMany).toHaveBeenCalledWith({
    where: { id: deal.id, companyId: "demo", version: 2 }, data: { stage: "WON", version: { increment: 1 } },
  });
  mocks.opportunity.updateMany.mockResolvedValueOnce({ count: 0 });
  expect(await saveDeal(data)).toHaveProperty("error");
});

it("permite vincular al editar y rechaza importes, versiones y etapas inválidos", async () => {
  await saveDeal(form({ operation: "edit", quoteId: "q", estimate: "" }));
  expect(mocks.opportunity.updateMany.mock.calls[0][0].data).toMatchObject({ quoteId: "q", estimateCents: null });
  for (const [key, value] of [["version", "-1"], ["stage", "constructor"], ["estimate", "-1"], ["estimate", "99999999"], ["title", " "]]) {
    expect(await saveDeal(form({ [key]: value }))).toHaveProperty("error");
  }
  expect(mocks.opportunity.create).not.toHaveBeenCalled();
});

it("interrumpe la lectura y escritura cuando el rol no está autorizado", async () => {
  mocks.role.mockRejectedValue(new Error("denegado"));
  await expect(PipelinePage()).rejects.toThrow("denegado");
  await expect(saveDeal(form())).rejects.toThrow("denegado");
  expect(mocks.opportunity.findMany).not.toHaveBeenCalled();
  expect(mocks.opportunity.create).not.toHaveBeenCalled();
});
