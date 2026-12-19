import { beforeEach, expect, it, vi } from "vitest";
import { followUpReason, draftMessage } from "@/lib/quotes/follow-up";
import { recordQuoteContact } from "@/lib/quotes/record-contact";
import { quoteReminders } from "@/lib/quotes/reminders";
import { clientHistory } from "@/lib/clients/history";

const f = vi.hoisted(() => ({
  role: vi.fn(), transaction: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn(), create: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => ({ $transaction: f.transaction, quote: { findMany: f.findMany } }) }));
vi.mock("@/lib/auth/guards", () => ({ requireRole: f.role }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/generated/prisma/client", () => ({ Role: { ADMIN: "ADMIN", MANAGER: "MANAGER" } }));

const now = new Date("2026-03-29T22:15:00Z");
const base = {
  status: "SENT" as const, id: "q", client: { name: "Olivo" }, clientId: "c", number: "2026-001",
  sentAt: new Date("2026-03-23T12:00Z"), validUntil: null, convertedWorkOrderId: null, followUps: [],
};
function data() {
  const form = new FormData();
  for (const [k,v] of Object.entries({ companyId: "otra", clientId: "otro", quoteId: "q", previous: "", kind: "CALL", note: "Medición" })) form.set(k, v);
  return form;
}

beforeEach(() => {
  vi.resetAllMocks();
  f.role.mockResolvedValue({ company: { id: "a" }, user: { id: "u" } });
  f.transaction.mockImplementation(fn => fn({ quote: { findFirst: f.findFirst }, clientNote: { create: f.create }, client: { update: f.update } }));
  f.findFirst.mockResolvedValue(base);
});

it("cuenta días de Madrid alrededor del cambio de hora y prioriza el vencimiento", () => {
  expect(followUpReason(base, now)?.reason).toBe("waiting");
  expect(followUpReason(base, new Date("2026-03-29T21:59Z"))).toBeNull();
  const reason = (day: string) => followUpReason({ ...base, validUntil: new Date(day + "T23:59:59Z") }, now);
  expect(reason("2026-04-03")?.reason).toBe("waiting");
  expect(reason("2026-04-02")?.reason).toBe("expiring");
  expect(reason("2026-03-30")?.label).toBe("Vence hoy");
  expect(reason("2026-03-29")?.reason).toBe("expired");
  expect(reason("2026-02-28")?.reason).toBe("expired");
  expect(reason("2026-02-27")).toBeNull();
});

it("omite documentos decididos, no enviados, convertidos y contactos recientes", () => {
  for (const status of ["DRAFT", "ACCEPTED", "REJECTED"] as const) {
    expect(followUpReason({ ...base, status }, now)).toBeNull();
  }
  expect(followUpReason({ ...base, sentAt: null }, now)).toBeNull();
  expect(followUpReason({ ...base, convertedWorkOrderId: "o" }, now)).toBeNull();
  expect(followUpReason({ ...base, followUps: [{ occurredAt: now }] }, now)).toBeNull();
  expect(followUpReason({ ...base, followUps: [{ occurredAt: base.sentAt }] }, now)?.reason).toBe("waiting");
});

it("separa dos ofertas del mismo cliente y filtra por empresa y responsable", async () => {
  f.findMany.mockResolvedValue([base, { ...base, id: "b", followUps: [{ occurredAt: now }] }]);
  const rows = await quoteReminders("a", now, "u");
  expect(rows.map(q => q.id)).toEqual(["q"]);
  expect(f.findMany.mock.calls[0][0].where).toMatchObject({ companyId: "a", client: { companyId: "a", ownerId: "u" } });
  expect(f.findMany.mock.calls[0][0].select.followUps).toMatchObject({ where: { companyId: "a" }, take: 1 });
  expect(draftMessage("Empresa", "Ana", "P1", "Cocina", "expired")).toContain("propuesta actualizada");
});

it("registra canal y autor reales, enlaza la nota y deja intactas las citas", async () => {
  expect(await recordQuoteContact(data())).toEqual({ ok: true });
  expect(f.role).toHaveBeenCalledWith("ADMIN", "MANAGER");
  expect(f.findFirst.mock.calls[0][0].where).toMatchObject({ companyId: "a", id: "q", client: { companyId: "a" } });
  const note = f.create.mock.calls[0][0].data;
  expect(note).toMatchObject({ companyId: "a", clientId: "c", authorId: "u", kind: "CALL", quoteId: "q" });
  expect(f.update.mock.calls[0][0].data).toEqual({ lastContactAt: note.occurredAt });
  expect(clientHistory([{ ...note, id: "n", authorName: "Ana" }], [], [])[0].href).toBe("/presupuestos/q#seguimiento");
  expect(f.transaction.mock.calls[0][1]).toEqual({ isolationLevel: "Serializable" });
});

it("rechaza reenvíos, estados obsoletos, conflictos y falta de permisos", async () => {
  for (const quote of [null, { ...base, status: "ACCEPTED" }, { ...base, followUps: [{ id: "n" }] }]) {
    f.findFirst.mockResolvedValueOnce(quote);
    expect(await recordQuoteContact(data())).toHaveProperty("error");
  }
  f.transaction.mockRejectedValueOnce({ code: "P2034" });
  expect(await recordQuoteContact(data())).toHaveProperty("error");
  f.role.mockRejectedValueOnce(new Error("denegado"));
  await expect(recordQuoteContact(data())).rejects.toThrow("denegado");
  expect(f.create).not.toHaveBeenCalled();
});
