import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import CommercialPage from "@/app/(app)/clientes/comercial/page";
import { commercialPanel } from "@/lib/clients/commercial";
import { attentionReason, followUpLabel, nextMadridMidnight } from "@/lib/clients/domain";

const mocks = vi.hoisted(() => ({ role: vi.fn(), clients: vi.fn(), quotes: vi.fn() }));
vi.mock("@/lib/auth/guards", () => ({ requireRole: mocks.role }));
vi.mock("@/lib/generated/prisma/client", () => ({ Role: { ADMIN: "ADMIN", MANAGER: "MANAGER" } }));
vi.mock("@/lib/db", () => ({ getPrisma: () => ({
  client: { findMany: mocks.clients }, quote: { findMany: mocks.quotes },
}) }));

const now = new Date("2026-03-28T23:15:00Z");
beforeEach(() => {
  vi.useFakeTimers().setSystemTime(now);
  mocks.role.mockResolvedValue({ company: { id: "demo" } });
  mocks.clients.mockResolvedValue([]);
  mocks.quotes.mockResolvedValue([]);
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

it("limita el panel a oficina y a la empresa de sesión, incluso vacío", async () => {
  const html = renderToStaticMarkup(await CommercialPage());
  expect(mocks.role).toHaveBeenCalledWith("ADMIN", "MANAGER");
  expect(mocks.clients.mock.calls[0][0].where).toMatchObject({
    companyId: "demo", OR: [
      { nextFollowUpAt: { lt: new Date("2026-03-29T22:00:00Z") } },
      { status: "POTENTIAL", nextFollowUpAt: null },
    ],
  });
  expect(mocks.quotes.mock.calls[0][0].where).toMatchObject({ companyId: "demo", status: "SENT" });
  expect(html).toContain("Estás al día");
  expect(html).toContain("No hay presupuestos vigentes");
});

it("no consulta datos cuando la guarda deniega el acceso", async () => {
  mocks.role.mockRejectedValueOnce(new Error("denegado"));
  await expect(CommercialPage()).rejects.toThrow("denegado");
  expect(mocks.clients).not.toHaveBeenCalled();
  expect(mocks.quotes).not.toHaveBeenCalled();
});

it("distingue el día de Madrid antes de las nueve y al cambiar de hora", () => {
  const client = { status: "ACTIVE" as const, lastContactAt: null, nextFollowUpAt: new Date("2026-03-29T09:00:00Z") };
  expect(followUpLabel(client, now)).toBe("Seguimiento para hoy");
  expect(attentionReason(client, now)?.label).toBe("Seguimiento para hoy");
  expect(attentionReason(client, new Date("2026-03-29T22:01:00Z"))?.label).toContain("hace 1 día");
  expect(nextMadridMidnight(new Date("2026-10-25T00:15:00Z"))).toEqual(new Date("2026-10-25T23:00:00Z"));
});

it("prioriza el interlocutor, permite programar y no ofrece teléfonos inválidos", async () => {
  mocks.clients.mockResolvedValue([
    { id: "a", name: "Álamo", nextFollowUpAt: new Date("2026-03-28T09:00Z"), phone: "600000001", contactPhone: "600 000 002" },
    { id: "b", name: "Olivo", nextFollowUpAt: new Date("2026-03-29T09:00Z"), phone: "-" },
    { id: "c", name: "Pino", nextFollowUpAt: null, owner: { name: "Ana" } },
  ]);
  const html = renderToStaticMarkup(await CommercialPage());
  expect(html).toContain("Atrasado");
  expect(html).toContain("Potenciales sin seguimiento · 1");
  expect(html).toContain("Responsable · Ana");
  expect(html).toContain("/clientes/c/editar#nextFollowUpAt");
  expect(html.match(/tel:[0-9]+/g)).toEqual(["tel:600000002"]);
});

it("suma con IVA propio y excluye caducados y convertidos sin truncar la cartera", async () => {
  const quote = { status: "SENT", client: { name: "Demo" }, taxRate: 10, validUntil: null,
    lines: [{ quantity: 1.5, unitPriceCents: 1000 }] };
  mocks.quotes.mockResolvedValue([
    ...Array.from({ length: 25 }, (_, id) => ({ ...quote, id: String(id) })),
    { ...quote, id: "primero", taxRate: 0, validUntil: new Date("2026-04-04") },
    { ...quote, id: "caducado", validUntil: new Date("2026-03-20") },
    { ...quote, id: "convertido", convertedWorkOrderId: "parte" },
  ]);
  const panel = await commercialPanel("demo");
  expect(panel.totalCents).toBe(25 * 1650 + 1500);
  expect(panel.pending[0].id).toBe("primero");
  expect(panel.expired.map(q => q.id)).toEqual(["caducado"]);
});
