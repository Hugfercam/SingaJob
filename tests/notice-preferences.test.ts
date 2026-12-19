import { beforeEach, expect, it, vi } from "vitest";
import { GET, PUT } from "@/app/api/avisos/preferencias/route";
import { channels, defaults, parsePreferences } from "@/lib/work-orders/notice-preferences";
import { listNotices, openNotice, publishAssignment, publishNotice } from "@/lib/work-orders/notices";
import { createWorkOrder } from "@/lib/work-orders/actions";
import { assignWorkOrder } from "@/lib/team/actions";

const f = vi.hoisted(() => ({
  actor: vi.fn(), schedule: vi.fn(), role: vi.fn(),
  user: { findFirst: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
  client: { findFirst: vi.fn() },
  workOrder: { create: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
  workOrderNotice: {
    findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), createManyAndReturn: vi.fn(),
  },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => f }));
vi.mock("@/lib/api/auth", async original => ({
  ...await original<typeof import("@/lib/api/auth")>(), getActor: f.actor,
}));
vi.mock("@/lib/auth/guards", () => ({ requireRole: f.role }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/work-orders/push", () => ({ schedulePush: f.schedule }));

const tech = { companyId: "a", userId: "t", role: "TECHNICIAN" } as const;
const created = [{ id: 8, recipientId: "t" }];
const create = f.workOrderNotice.createManyAndReturn;
const request = (owner: string, value?: unknown) => new Request("https://example.org/api/avisos/preferencias", {
  method: value ? "PUT" : "GET", headers: { "X-SignaJob-Owner": owner }, body: JSON.stringify(value),
});

beforeEach(() => {
  vi.resetAllMocks();
  f.actor.mockResolvedValue(tech);
  f.role.mockResolvedValue({ company: { id: "a" }, user: { name: "Oficina" } });
  f.user.findFirst.mockResolvedValue({ id: "t", noticePreferences: null });
  f.user.updateMany.mockResolvedValue({ count: 1 });
  create.mockResolvedValue(created);
});

it("guarda solo las preferencias de la cuenta activa y rechaza sesiones distintas", async () => {
  expect((await GET(request("a:t"))).headers.get("Cache-Control")).toContain("no-store");
  expect((await PUT(request("b:t", defaults()))).status).toBe(403);
  expect((await PUT(request("a:t", { ...defaults(), id: "otro" }))).status).toBe(200);
  expect(f.user.updateMany).toHaveBeenCalledExactlyOnceWith({
    where: { id: "t", companyId: "a", active: true, role: "TECHNICIAN" },
    data: { noticePreferences: defaults() },
  });
});

it("solo permite activar el resumen comercial a oficina", async () => {
  const enabled = { ...defaults(), agendaPush: true };
  await PUT(request("a:t", enabled));
  expect(f.user.updateMany.mock.calls[0][0].data.noticePreferences.agendaPush).toBe(false);
  f.actor.mockResolvedValue({ ...tech, role: "MANAGER" });
  await PUT(request("a:t", enabled));
  expect(f.user.updateMany.mock.calls[1][0].data.noticePreferences.agendaPush).toBe(true);
});

it("rechaza datos incompletos, horas inválidas, franjas ambiguas y zonas inventadas", async () => {
  expect(parsePreferences({ ...defaults(), COMPLETED: { bell: "false" } })).toBeNull();
  for (const patch of [{ start: "24:00" }, { end: "20:00" }, { zone: "Unknown/Invalid" }]) {
    const prefs = defaults();
    Object.assign(prefs.quiet, { enabled: true }, patch);
    expect((await PUT(request("a:t", prefs))).status).toBe(400);
  }
  expect(f.user.updateMany).not.toHaveBeenCalled();
});

it("silencia desde el inicio hasta justo antes del final, con medianoche y horario de verano", () => {
  const prefs = defaults();
  prefs.quiet.enabled = true;
  const at = (iso: string) => channels(prefs, "ASSIGNED", new Date(iso + ":00Z"));
  expect(at("2026-07-01T17:59").push).toBe(true);
  expect(at("2026-07-01T18:00")).toEqual({ bell: true, push: false });
  expect(at("2026-07-01T22:00").push).toBe(false);
  expect(at("2026-07-02T06:00").push).toBe(true);
  expect(at("2026-12-01T18:00").push).toBe(true);
  prefs.quiet.zone = "Atlantic/Canary";
  expect(at("2026-07-01T18:00").push).toBe(true);
  prefs.quiet.start = "06:00";
  expect(at("2026-07-01T05:30").push).toBe(false);
  expect(at("2026-07-01T07:00").push).toBe(true);
});

it("separa campana y push por destinatario y omite eventos desmarcados", async () => {
  f.user.findMany.mockResolvedValue([[true,false],[false,true],[false,false]].map(([bell,push], i) => ({
    id: String(i), noticePreferences: { ...defaults(), IN_PROGRESS: { bell, push } },
  })));
  create.mockResolvedValue([{ id: 4, recipientId: "0" }, { id: 5, recipientId: "1" }]);
  await publishNotice(tech, "w", "IN_PROGRESS", new Date(), null);
  expect(create.mock.calls[0][0].data).toMatchObject([
    { recipientId: "0", inBell: true }, { recipientId: "1", inBell: false },
  ]);
  expect(f.schedule).toHaveBeenCalledWith("a", [{ id: 5, recipientId: "1" }], "IN_PROGRESS");
});

it("solo permite al técnico consultar sus asignaciones aún vinculadas", async () => {
  f.workOrderNotice.findMany.mockResolvedValue([]);
  await listNotices(tech);
  const scope = {
    companyId: "a", recipientId: "t", status: null, assignmentKey: { not: null },
    workOrder: { companyId: "a", assignedToId: "t" },
  };
  expect(f.workOrderNotice.findMany.mock.calls[0][0].where).toEqual({ ...scope, inBell: true });
  expect(await openNotice(tech, 8)).toBeNull();
  expect(f.workOrderNotice.findFirst.mock.calls[0][0].where).toEqual({ ...scope, id: 8 });
});

it("omite el aviso cuando el técnico desactiva ambos canales", async () => {
  f.user.findFirst.mockResolvedValue({ noticePreferences: {
    ...defaults(), ASSIGNED: { bell: false, push: false },
  } });
  await publishAssignment("a", "w", "t", "key", "Oficina");
  expect(create).not.toHaveBeenCalled();
  expect(f.schedule).not.toHaveBeenCalled();
});

it("avisa una sola vez al cambiar el técnico y evita duplicados o cambios concurrentes", async () => {
  const form = new FormData();
  form.set("workOrderId", "w");
  form.set("userId", "t");
  f.workOrder.findFirst.mockResolvedValueOnce({ id: "w", assignedToId: "t" })
    .mockResolvedValue({ id: "w", assignedToId: "anterior" });
  f.workOrder.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
  await assignWorkOrder(form);
  expect(f.workOrder.updateMany).not.toHaveBeenCalled();
  await assignWorkOrder(form);
  expect(create).not.toHaveBeenCalled();
  await assignWorkOrder(form);
  expect(f.schedule).toHaveBeenCalledExactlyOnceWith("a", created, "ASSIGNED");
  const mutation = f.workOrder.updateMany.mock.calls[1][0];
  expect(mutation.where).toEqual({ id: "w", assignedToId: "anterior", companyId: "a" });
  expect(create.mock.calls[0][0].data[0]).toMatchObject({
    recipientId: "t", status: null, assignmentKey: mutation.data.assignmentKey,
  });
});

it("notifica la asignación inicial tras crear el parte", async () => {
  f.client.findFirst.mockResolvedValue({ id: "c" });
  f.workOrder.create.mockResolvedValue({ id: "w" });
  const form = new FormData();
  form.set("title", "Ejemplo");
  form.set("clientId", "c");
  form.set("assignedToId", "t");
  await createWorkOrder(null, form);
  const key = f.workOrder.create.mock.calls[0][0].data.assignmentKey;
  expect(key).toBeTruthy();
  expect(create.mock.calls[0][0].data[0]).toMatchObject({
    assignmentKey: key, recipientId: "t", companyId: "a", workOrderId: "w",
  });
  expect(f.schedule).toHaveBeenCalledWith("a", created, "ASSIGNED");
});
