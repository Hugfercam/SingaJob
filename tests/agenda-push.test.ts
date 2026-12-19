import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cron/agenda/route";
import { sendAgendaDigests } from "@/lib/clients/agenda-push";
import { defaults, parsePreferences } from "@/lib/work-orders/notice-preferences";

const f = vi.hoisted(() => ({
  pushSubscription: { findMany: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  client: { findMany: vi.fn() }, quote: { findMany: vi.fn() }, config: vi.fn(), send: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => f }));
vi.mock("@/lib/auth/session", () => ({ IDLE_DAYS: 7 }));
vi.mock("@/lib/work-orders/push", () => ({ pushConfig: f.config, validEndpoint: (s: string) => s === "mock" }));
vi.mock("web-push", () => ({ sendNotification: f.send }));
const now = new Date("2026-03-29T08:00:00Z");
const prefs = { ...defaults(), agendaPush: true };
const device = { id: "p", sessionId: "s", endpoint: "mock", session: { user: { companyId: "a", id: "u", noticePreferences: prefs } } };
const table = f.pushSubscription;
beforeEach(() => {
  vi.resetAllMocks();
  f.quote.findMany.mockResolvedValue([]);
  f.config.mockReturnValue({});
  table.findMany.mockResolvedValue([device]);
  table.updateMany.mockResolvedValue({ count: 1 });
  f.client.findMany.mockResolvedValue([{ nextFollowUpAt: now }, { nextFollowUpAt: new Date("2026-02-01") }]);
});
afterEach(() => { vi.unstubAllEnvs(); });

it("solo admite la tarea privada con GET, sin parámetros y con secreto válido", async () => {
  const key = randomBytes(32).toString("hex");
  vi.stubEnv("CRON_SECRET", key);
  const request = (secret: string, method = "GET", suffix = "") => new Request("https://example.org/api/cron/agenda" + suffix, {
    method, headers: { authorization: "Bearer " + secret },
  });
  expect((await GET(request("incorrecto"))).status).toBe(401);
  expect((await GET(request(key, "HEAD"))).status).toBe(405);
  expect((await GET(request(key, "GET", "?owner=a"))).status).toBe(400);
  expect(table.findMany).not.toHaveBeenCalled();
  f.config.mockReturnValue(null);
  expect(await (await GET(request(key))).json()).toMatchObject({ configured: false, sent: 0 });
  expect(table.findMany).not.toHaveBeenCalled();
});

it("reserva una vez por dispositivo y día, filtra por empresa y envía solo recuentos", async () => {
  table.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  await Promise.all([sendAgendaDigests(now), sendAgendaDigests(now)]);
  expect(table.findMany.mock.calls[0][0].where.session).toMatchObject({
    expiresAt: { gt: now }, lastUsedAt: { gt: expect.any(Date) },
    user: { active: true, role: { in: ["ADMIN", "MANAGER"] }, noticePreferences: { path: ["agendaPush"], equals: true } },
  });
  expect(f.client.findMany.mock.calls[0][0]).toEqual({
    where: { ownerId: "u", companyId: "a", nextFollowUpAt: { lt: new Date("2026-03-29T22:00Z") } },
    select: { nextFollowUpAt: true },
  });
  const claim = table.updateMany.mock.calls[0][0];
  expect(claim.data.agendaDay).toEqual(new Date("2026-03-29"));
  expect(claim.where.AND[0].OR).toEqual([{ agendaDay: null }, { agendaDay: { lt: new Date("2026-03-29") } }]);
  expect(claim.where.AND[1].session.user).toMatchObject({ companyId: "a", id: "u", ownedClients: { some: { companyId: "a", ownerId: "u" } } });
  expect(f.send).toHaveBeenCalledTimes(1);
  expect(JSON.parse(f.send.mock.calls[0][1])).toEqual({ status: "AGENDA", today: 1, overdue: 1 });
});

it("incluye presupuestos sin citas y solo envía el recuento al responsable", async () => {
  f.client.findMany.mockResolvedValue([]);
  f.quote.findMany.mockResolvedValue([{
    id: "q", companyId: "a", status: "SENT", sentAt: new Date("2026-03-20"), validUntil: null,
    client: { name: "Olivo" }, followUps: [], convertedWorkOrderId: null,
  }]);
  await sendAgendaDigests(now);
  expect(f.quote.findMany.mock.calls[0][0].where.client).toEqual({ companyId: "a", ownerId: "u" });
  expect(table.updateMany.mock.calls[0][0].where.AND[1].session.user.ownedClients.some).toMatchObject({
    companyId: "a", ownerId: "u", quotes: { some: { companyId: "a", id: { in: ["q"] } } },
  });
  expect(JSON.parse(f.send.mock.calls[0][1])).toEqual({ status: "AGENDA", today: 0, overdue: 0, quotes: 1 });
});

it("respeta opciones antiguas, silencio, destinos inválidos y días sin citas", async () => {
  expect(parsePreferences({ ...prefs, agendaPush: undefined })?.agendaPush).toBe(false);
  expect(parsePreferences({ ...prefs, agendaPush: "true" })).toBeNull();
  const silent = { ...prefs, quiet: { ...prefs.quiet, enabled: true, end: "11:00" } };
  table.findMany.mockResolvedValueOnce([defaults(), silent].map(noticePreferences =>
    ({ ...device, session: { user: { ...device.session.user, noticePreferences } } })));
  await sendAgendaDigests(now);
  table.findMany.mockResolvedValueOnce([{ ...device, endpoint: "inválido" }]);
  await sendAgendaDigests(now);
  expect(f.client.findMany).not.toHaveBeenCalled();
  f.client.findMany.mockResolvedValue([]);
  await sendAgendaDigests(now);
  expect(table.updateMany).not.toHaveBeenCalled();
  expect(f.send).not.toHaveBeenCalled();
});

it("libera el intento temporal y retira únicamente la suscripción caducada", async () => {
  f.send.mockRejectedValueOnce({ statusCode: 503 }).mockRejectedValueOnce({ statusCode: 410 });
  expect((await sendAgendaDigests(now)).failed).toBe(1);
  expect(table.updateMany.mock.calls[1][0]).toMatchObject({
    where: { sessionId: "s", id: "p", agendaDay: new Date("2026-03-29") }, data: { agendaDay: null },
  });
  await sendAgendaDigests(now);
  expect(table.deleteMany).toHaveBeenCalledWith({ where: expect.objectContaining({ id: "p", sessionId: "s", endpoint: "mock" }) });
});
