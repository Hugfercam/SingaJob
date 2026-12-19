import { createECDH, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/avisos/push/route";
import { schedulePush, validEndpoint } from "@/lib/work-orders/push";

const f = vi.hoisted(() => ({
  db: {
    pushSubscription: { findUnique: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn(), findMany: vi.fn() },
    workOrderNotice: { findFirst: vi.fn(), updateMany: vi.fn() },
  },
  read: vi.fn(), send: vi.fn(), after: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => f.db }));
vi.mock("@/lib/auth/session", () => ({ readSession: f.read, IDLE_DAYS: 7 }));
vi.mock("web-push", () => ({ sendNotification: f.send }));
vi.mock("next/server", async original => ({ ...await original<typeof import("next/server")>(), after: f.after }));

const pair = createECDH("prime256v1");
const publicKey = pair.generateKeys().toString("base64url");
const endpoint = "https://fcm.googleapis.com/fcm/send/demo";
const subscription = { endpoint, keys: { p256dh: publicKey, auth: randomBytes(16).toString("base64url") } };
const session = { sessionId: "s", user: { companyId: "demo", id: "m", role: "MANAGER" } };
const table = f.db.pushSubscription;
function post(action: string, data = {}, owner = "demo:m") {
  return POST(new Request("https://example.org/api/avisos/push", {
    method: "POST", headers: owner ? { "X-SignaJob-Owner": owner } : {},
    body: JSON.stringify({ action, ...data }),
  }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("WEB_PUSH_PUBLIC_KEY", publicKey);
  vi.stubEnv("WEB_PUSH_PRIVATE_KEY", pair.getPrivateKey().toString("base64url"));
  vi.stubEnv("WEB_PUSH_SUBJECT", "mailto:test@example.org");
  f.read.mockResolvedValue(session);
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

it("limita el alta y la baja a la sesión actual, sin exponer claves privadas", async () => {
  const response = await post("enable", { publicKey, subscription, sessionId: "otro" });
  expect(await response.json()).toEqual({ active: true, publicKey });
  expect(table.upsert.mock.calls[0][0].where).toEqual({ sessionId: "s" });
  table.findUnique.mockResolvedValue({ endpoint });
  expect(await (await post("status", { endpoint })).json()).toEqual({ active: true, publicKey });
  await post("disable", { sessionId: "otro" });
  expect(table.deleteMany).toHaveBeenCalledWith({ where: { sessionId: "s" } });
});

it("rechaza sesiones ausentes y cambios de cuenta", async () => {
  for (const owner of ["", "demo:x", "otra:m"]) expect((await post("disable", {}, owner)).status).toBe(403);
  f.read.mockResolvedValue(null);
  expect((await post("disable")).status).toBe(403);
  expect(table.deleteMany).not.toHaveBeenCalled();
});

it("valida las claves y los destinos antes de almacenarlos", async () => {
  for (const url of ["https://localhost/a", "https://fcm.googleapis.com.evil.org/a", "https://user@web.push.apple.com/a",
    "https://web.push.apple.com:8080/a", "http://updates.push.services.mozilla.com/a"]) expect(validEndpoint(url)).toBe(false);
  expect(validEndpoint("https://web.push.apple.com/demo")).toBe(true);
  expect((await post("enable", { publicKey, subscription: { endpoint, keys: {} } })).status).toBe(400);
  expect(table.upsert).not.toHaveBeenCalled();
});

it("omite duplicados y funciona sin configuración", async () => {
  schedulePush("demo", [], "COMPLETED");
  vi.stubEnv("WEB_PUSH_PRIVATE_KEY", "");
  schedulePush("demo", [{ recipientId: "m", id: 2 }], "COMPLETED");
  expect(f.after).not.toHaveBeenCalled();
  expect(await (await post("status")).json()).toEqual({ active: false, publicKey: null });
});

it("envía tras la respuesta y retira solo destinos caducados", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  table.findMany.mockResolvedValue(["a","b","c","d"].map(id => ({
    ...subscription.keys, id, endpoint: endpoint + id, session: { userId: "m" },
  })));
  for (const statusCode of [410, 404, 503]) f.send.mockRejectedValueOnce({ statusCode });
  schedulePush("demo", [{ recipientId: "m", id: 8 }], "IN_PROGRESS");
  expect(f.send).not.toHaveBeenCalled();
  await f.after.mock.calls[0][0]();
  expect(table.findMany.mock.calls[0][0].where.session).toMatchObject({
    expiresAt: { gt: expect.any(Date) }, lastUsedAt: { gt: expect.any(Date) },
    user: { companyId: "demo", active: true, id: { in: ["m"] }, role: { in: ["ADMIN", "MANAGER"] } },
  });
  expect(f.send).toHaveBeenCalledTimes(4);
  expect(JSON.parse(f.send.mock.calls[0][1])).toEqual({ notice: 8, status: "IN_PROGRESS" });
  expect(table.deleteMany.mock.calls.map(([args]) => args.where.id)).toEqual(["a","b"]);
});

it("al abrir comprueba empresa y destinatario antes de revelar el parte", async () => {
  const notices = f.db.workOrderNotice;
  expect(await (await post("open", { id: 7 })).json()).toEqual({ workOrderId: null });
  expect(notices.updateMany).not.toHaveBeenCalled();
  expect(notices.findFirst.mock.calls[0][0].where).toEqual({
    status: { not: null }, companyId: "demo", recipientId: "m", id: 7, workOrder: { companyId: "demo" },
  });
  notices.findFirst.mockResolvedValue({ workOrderId: "parte" });
  expect(await (await post("open", { id: 7 })).json()).toEqual({ workOrderId: "parte" });
  expect(notices.updateMany).toHaveBeenCalledOnce();
});

it("el worker muestra texto fijo y nunca abre una URL del mensaje", () => {
  const handlers: Record<string, (event: unknown) => void> = {};
  const showNotification = vi.fn(), openWindow = vi.fn();
  runInNewContext(readFileSync("public/sw.js", "utf8"), { self: {
    addEventListener: (name: string, callback: typeof handlers[string]) => { handlers[name] = callback; },
    registration: { showNotification }, clients: { openWindow },
  } });
  handlers.push({ waitUntil: vi.fn(), data: { json: () => ({ notice: 5, status: "COMPLETED", title: "privado" }) } });
  const [title, options] = showNotification.mock.calls[0];
  expect(title).toBe("SignaJob");
  expect(options).toMatchObject({ body: "Se ha cerrado un parte.", tag: "aviso-5" });
  handlers.notificationclick({ waitUntil: vi.fn(), notification: { ...options, close: vi.fn() } });
  expect(openWindow).toHaveBeenCalledWith("/panel#aviso-5");
  handlers.push({ waitUntil: vi.fn(), data: { json: () => ({ status: "AGENDA", today: 3, overdue: 2, url: "https://example.org" }) } });
  const agenda = showNotification.mock.calls[1][1];
  expect(agenda).toMatchObject({ body: "Agenda comercial · Hoy 3 · Atrasados 2", tag: "agenda" });
  handlers.notificationclick({ waitUntil: vi.fn(), notification: { ...agenda, close: vi.fn() } });
  expect(openWindow).toHaveBeenLastCalledWith("/clientes/comercial/agenda?vista=dia&responsable=yo");
  handlers.push({ waitUntil: vi.fn(), data: { json: () => ({ status: "AGENDA", today: 0, overdue: 0, quotes: 4 }) } });
  expect(showNotification.mock.calls[2][1].body).toContain("Presupuestos 4");
});

it("permite el alta del técnico y filtra los envíos por asignación vigente", async () => {
  f.read.mockResolvedValue({ ...session, user: { ...session.user, role: "TECHNICIAN" } });
  expect((await post("enable", { publicKey, subscription })).status).toBe(200);
  table.findMany.mockResolvedValue([{ ...subscription.keys, id: "x", endpoint, session: { userId: "m" } }]);
  schedulePush("demo", [{ recipientId: "m", id: 8 }], "ASSIGNED");
  await f.after.mock.calls[0][0]();
  expect(table.findMany.mock.calls[0][0].where.session.user).toMatchObject({
    role: "TECHNICIAN", id: { in: ["m"] }, active: true, companyId: "demo",
    notices: { some: { companyId: "demo", id: { in: [8] }, assignmentKey: { not: null } } },
  });
  expect(JSON.parse(f.send.mock.calls[0][1])).toEqual({ notice: 8, status: "ASSIGNED" });
});
