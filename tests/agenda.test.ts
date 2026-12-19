import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AgendaPage from "@/app/(app)/clientes/comercial/agenda/page";
import { agendaPeriod, getAgenda } from "@/lib/clients/agenda";
import { scheduleFollowUp } from "@/lib/clients/schedule";
import { addClientNote } from "@/lib/clients/actions";
import { followUpDate } from "@/lib/clients/domain";

const f = vi.hoisted(() => ({
  role: vi.fn(), quote: { findMany: vi.fn() },
  client: { findMany: vi.fn(), updateMany: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
  user: { findMany: vi.fn(), findFirst: vi.fn() },
  clientNote: { create: vi.fn() }, $transaction: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => f }));
vi.mock("@/lib/auth/guards", () => ({ requireRole: f.role }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(), useRouter: () => ({}) }));
vi.mock("@/lib/generated/prisma/client", () => ({ Role: { ADMIN: "ADMIN", MANAGER: "MANAGER" } }));

const now = new Date("2026-03-29T22:30:00Z");
const base = { name: "Olivo", updatedAt: now, ownerId: "u", followUpKind: "CALL", phone: "600000001" };
beforeEach(() => {
  vi.resetAllMocks();
  f.quote.findMany.mockResolvedValue([]);
  vi.useFakeTimers().setSystemTime(now);
  f.role.mockResolvedValue({ company: { id: "a" }, user: { id: "u" } });
  f.user.findMany.mockResolvedValue([{ id: "u", name: "Ana" }]);
  f.client.findMany.mockResolvedValue([
    { ...base, id: "1", nextFollowUpAt: followUpDate("2026-03-27") },
    { ...base, id: "2", nextFollowUpAt: followUpDate("2026-03-30") },
    { ...base, id: "3", ownerId: null, nextFollowUpAt: followUpDate("2026-04-04") },
    { ...base, id: "4", nextFollowUpAt: null },
  ]);
});
afterEach(() => { vi.useRealTimers(); });

it("calcula semanas de lunes a domingo incluso con cambio de hora y de año", () => {
  const period = agendaPeriod({ fecha: "2026-02-30" }, now);
  expect(period.today).toBe("2026-03-30");
  expect(period.week[6]).toBe("2026-04-05");
  expect(agendaPeriod({ fecha: "2027-01-01" }, now).week[0]).toBe("2026-12-28");
  expect(agendaPeriod({ fecha: "2026-10-25", vista: "dia" }, now).days).toEqual(["2026-10-25"]);
  expect(followUpDate("2026-02-29")).toBeNull();
});

it("filtra por empresa y responsable y evita repetir vencidos dentro de la vista", async () => {
  const mine = await getAgenda("a", "u", { responsable: "yo" });
  expect(f.client.findMany.mock.calls[0][0].where).toEqual({ companyId: "a" });
  expect(f.user.findMany.mock.calls[0][0].where).toEqual({ companyId: "a", active: true });
  expect(mine.dueToday).toBe(1);
  expect(mine.outside.map(c => c.id)).toEqual(["1"]);
  expect(mine.byDay.flatMap(d => d.rows).map(c => c.id)).toEqual(["2"]);
  const past = await getAgenda("a", "u", { fecha: "2026-03-27" });
  expect(past.outside).toHaveLength(0);
  const unassigned = await getAgenda("a", "u", { responsable: "sin" });
  expect(unassigned.byDay.flatMap(d => d.rows).map(c => c.id)).toEqual(["3"]);
});

it("muestra la agenda de oficina con llamada, reprogramación y vista vacía", async () => {
  const html = renderToStaticMarkup(await AgendaPage({ searchParams: Promise.resolve({}) }));
  expect(f.role).toHaveBeenCalledWith("ADMIN", "MANAGER");
  expect(html).toContain("tel:600000001");
  expect(html).toContain("cliente=2#programar");
  expect(html).toContain("Llamada");
  f.client.findMany.mockResolvedValue([]);
  expect(renderToStaticMarkup(await AgendaPage({ searchParams: Promise.resolve({}) }))).toContain("Sin seguimientos para esta semana");
});

function form() {
  const data = new FormData();
  for (const [k,v] of Object.entries({ companyId: "b", clientId: "c", ownerId: "u", kind: "VISIT", date: "2026-04-01", updatedAt: now.toISOString() })) data.set(k,v);
  return data;
}

it("protege la edición ante cambios simultáneos, responsables ajenos y fechas imposibles", async () => {
  const data = form();
  expect(await scheduleFollowUp(data)).toHaveProperty("error");
  expect(f.user.findFirst.mock.calls[0][0].where).toEqual({ companyId: "a", active: true, id: "u" });
  expect(f.client.updateMany).not.toHaveBeenCalled();
  f.user.findFirst.mockResolvedValue({ id: "u" });
  f.client.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  expect(await scheduleFollowUp(data)).toEqual({ ok: true });
  expect(f.client.updateMany.mock.calls[0][0]).toEqual({
    where: { companyId: "a", id: "c", updatedAt: now },
    data: { ownerId: "u", followUpKind: "VISIT", nextFollowUpAt: followUpDate("2026-04-01") },
  });
  expect(await scheduleFollowUp(data)).toHaveProperty("error");
  data.set("date", "2026-04-31");
  expect(await scheduleFollowUp(data)).toHaveProperty("error");
  expect(f.client.updateMany).toHaveBeenCalledTimes(2);
});

it("una llamada solo cierra un seguimiento general o llamada vencida o de hoy", async () => {
  const data = form();
  data.set("kind","CALL");
  data.set("body","Llamada de prueba");
  f.client.findFirst.mockResolvedValue({ id: "c" });
  await addClientNote(null, data);
  expect(f.client.update.mock.calls[0][0].data).toEqual({ lastContactAt: now });
  expect(f.client.updateMany).toHaveBeenCalledWith({
    where: { companyId: "a", id: "c", nextFollowUpAt: { lt: new Date("2026-03-30T22:00Z") },
      OR: [{ followUpKind: null }, { followUpKind: "CALL" }] },
    data: { nextFollowUpAt: null, followUpKind: null },
  });
});

it("frena la lectura y la edición cuando la sesión no es de oficina", async () => {
  f.role.mockRejectedValue(new Error("denegado"));
  await expect(AgendaPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("denegado");
  await expect(scheduleFollowUp(form())).rejects.toThrow("denegado");
  expect(f.client.findMany).not.toHaveBeenCalled();
  expect(f.client.updateMany).not.toHaveBeenCalled();
});
