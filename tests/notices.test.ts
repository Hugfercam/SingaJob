import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { POST as change } from "@/app/api/partes/[id]/estado/route";
import { GET, POST } from "@/app/api/avisos/route";
import { changeStatus } from "@/lib/work-orders/service";
import { listNotices, markRead, queuedTime } from "@/lib/work-orders/notices";

const db = vi.hoisted(() => ({
  user: { findMany: vi.fn(), findFirst: vi.fn() },
  workOrder: { findFirst: vi.fn(), updateMany: vi.fn() },
  workOrderNotice: { createManyAndReturn: vi.fn(), updateMany: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  attachment: { findFirst: vi.fn() },
}));
const actor = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ getPrisma: () => db }));
vi.mock("@/lib/api/auth", async importOriginal => ({
  ...await importOriginal<typeof import("@/lib/api/auth")>(), getActor: actor,
}));

const technician = { userId: "t", companyId: "demo", role: "TECHNICIAN" } as const;
const manager = { userId: "m", companyId: "demo", role: "MANAGER" } as const;
const pending = { id: "p", status: "PENDING", fieldsSnapshot: [], values: {} };
const scope = { inBell: true, status: { not: null }, companyId: "demo", recipientId: "m", workOrder: { companyId: "demo" } };
const headers = { "X-SignaJob-Owner": "demo:m" };
const endpoint = "https://example.org/api/avisos";

beforeEach(() => {
  vi.resetAllMocks();
  actor.mockResolvedValue(manager);
  db.workOrderNotice.createManyAndReturn.mockResolvedValue([]);
  db.user.findMany.mockResolvedValue([{ id: "m" }, { id: "m2" }]);
  db.user.findFirst.mockResolvedValue({ name: "Técnico de prueba" });
  db.workOrder.findFirst.mockResolvedValue(pending);
  db.workOrder.updateMany.mockResolvedValue({ count: 1 });
  db.workOrderNotice.findMany.mockResolvedValue([]);
  db.workOrderNotice.count.mockResolvedValue(0);
});
afterEach(() => { vi.restoreAllMocks(); });

it("publica el inicio confirmado solo para la oficina activa de la empresa y excluye al autor", async () => {
  const local = new Date("2026-01-02T10:00:00Z");
  await changeStatus(technician, "p", "IN_PROGRESS", String(local.getTime()));
  expect(db.user.findMany).toHaveBeenCalledWith({
    where: { companyId: "demo", active: true, role: { in: ["ADMIN", "MANAGER"] }, id: { not: "t" } },
    select: { id: true, noticePreferences: true },
  });
  expect(db.workOrder.updateMany).toHaveBeenCalledWith(expect.objectContaining({
    where: expect.objectContaining({ companyId: "demo", assignedToId: "t", id: "p", status: "PENDING" }),
  }));
  expect(db.workOrderNotice.createManyAndReturn).toHaveBeenCalledWith({
    select: { id: true, recipientId: true },
    skipDuplicates: true,
    data: ["m", "m2"].map(recipientId => ({
      inBell: true, companyId: "demo", recipientId, actorName: "Técnico de prueba", status: "IN_PROGRESS",
      workOrderId: "p", unsigned: false, queuedAt: local, createdAt: expect.any(Date),
    })),
  });
  expect(db.attachment.findFirst).not.toHaveBeenCalled();
});

it.each([true, false])("indica la falta de firma en el propio cierre, firmado = %s", async signed => {
  db.workOrder.findFirst.mockResolvedValue({ ...pending, status: "IN_PROGRESS" });
  db.attachment.findFirst.mockResolvedValue(signed ? { id: "s" } : null);
  await changeStatus(technician, "p", "COMPLETED");
  expect(db.attachment.findFirst).toHaveBeenCalledWith({
    where: { companyId: "demo", workOrderId: "p", kind: "SIGNATURE_CLIENT" }, select: { id: true },
  });
  expect(db.workOrderNotice.createManyAndReturn).toHaveBeenCalledTimes(1);
  expect(db.workOrderNotice.createManyAndReturn.mock.calls[0][0].data[0]).toMatchObject({
    unsigned: !signed, status: "COMPLETED", queuedAt: null,
  });
});

it("omite inicios repetidos y cambios que perdieron una carrera", async () => {
  db.workOrder.findFirst.mockResolvedValue({ ...pending, status: "IN_PROGRESS" });
  expect((await changeStatus(technician, "p", "IN_PROGRESS")).ok).toBe(true);
  expect(db.workOrder.updateMany).not.toHaveBeenCalled();
  db.workOrder.updateMany.mockResolvedValue({ count: 0 });
  expect(await changeStatus(technician, "p", "COMPLETED")).toMatchObject({ status: 409 });
  expect(db.workOrderNotice.createManyAndReturn).not.toHaveBeenCalled();
});

it("un fallo del aviso no invalida el parte confirmado", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  db.workOrderNotice.createManyAndReturn.mockRejectedValue(new Error("sin servicio"));
  expect((await changeStatus(technician, "p", "IN_PROGRESS")).ok).toBe(true);
});

it("ignora horas de cola futuras o inválidas", () => {
  const date = new Date(5000);
  for (const raw of ["6000", "NaN", "0", "-1", null]) expect(queuedTime(raw, date)).toBeNull();
});

it("pagina el historial sin limitar el contador a la página visible", async () => {
  db.workOrderNotice.findMany.mockResolvedValue(Array.from({ length: 21 }, (_, i) => ({
    id: 30 - i, createdAt: new Date(), workOrder: { title: "Obra" },
  })));
  db.workOrderNotice.count.mockResolvedValue(46);
  const result = await listNotices(manager, 31);
  expect(result.items).toHaveLength(20);
  expect(result.more).toBe(true);
  expect(result.unread).toBe(46);
  expect(db.workOrderNotice.findMany.mock.calls[0][0].where).toEqual({ ...scope, id: { lt: 31 } });
  expect(db.workOrderNotice.count).toHaveBeenCalledWith({ where: { ...scope, readAt: null } });
});

it("la lectura individual y masiva se limita al destinatario y a los avisos ya recibidos", async () => {
  await markRead(manager, 10, true);
  await markRead({ ...manager, userId: "m2" }, 5, false);
  expect(db.workOrderNotice.updateMany.mock.calls.map(([args]) => args.where)).toEqual([
    { ...scope, readAt: null, id: { lte: 10 } },
    { ...scope, recipientId: "m2", readAt: null, id: 5 },
  ]);
});

it("rechaza sesiones cambiadas y usuarios sin sesión", async () => {
  for (const user of [{ ...manager, companyId: "other" }, null]) {
    actor.mockResolvedValue(user);
    const key = "demo:m";
    const request = new Request(endpoint, { headers: { "X-SignaJob-Owner": key } });
    expect((await GET(request)).status).toBe(403);
    expect((await POST(request)).status).toBe(403);
  }
  expect(db.workOrderNotice.findMany).not.toHaveBeenCalled();
  expect(db.workOrderNotice.updateMany).not.toHaveBeenCalled();
});

it("impide marcar todo sin límite y devuelve datos privados sin caché", async () => {
  expect((await POST(new Request(endpoint, { method: "POST", headers, body: '{"through":true}' }))).status).toBe(400);
  const response = await GET(new Request(endpoint, { headers }));
  expect(response.headers.get("Cache-Control")).toContain("no-store");
});

it.each(["IN_PROGRESS", "COMPLETED"])("ignora coordenadas de versiones anteriores en %s", async status => {
  actor.mockResolvedValue(technician);
  if (status === "COMPLETED") db.workOrder.findFirst.mockResolvedValue({ ...pending, status: "IN_PROGRESS" });
  const result = await change(new Request("https://example.org/api/partes/p/estado", {
    method: "POST", body: JSON.stringify({ status, location: { latitude: 1, longitude: 2 } }),
  }), { params: Promise.resolve({ id: "p" }) });
  expect(result.ok).toBe(true);
  const data = db.workOrder.updateMany.mock.calls[0][0].data;
  expect(data.status).toBe(status);
  expect(JSON.stringify(data)).not.toMatch(/latitude|longitude|location/i);
});
