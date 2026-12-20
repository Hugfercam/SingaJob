import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/obras/mapa/route";
import { GET as inbox } from "@/app/api/avisos/route";
import { fit, pixel, project, scaleBar, visibleTiles } from "@/lib/dashboard/map-geometry";
import { activeSites } from "@/lib/dashboard/site-map";
import { listNotices } from "@/lib/work-orders/notices";

const db = vi.hoisted(() => ({
  actor: vi.fn(), policy: vi.fn(), project: { findMany: vi.fn() },
  workOrder: { findMany: vi.fn() }, siteCheck: { findMany: vi.fn() },
  sitePrivacyAccess: { createMany: vi.fn() },
  workOrderNotice: { findMany: vi.fn(), count: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => ({ ...db, $transaction: (fn: (tx: typeof db) => unknown) => fn(db) }) }));
vi.mock("@/lib/api/auth", async original => ({
  ...await original<typeof import("@/lib/api/auth")>(), getActor: db.actor,
}));
vi.mock("@/lib/work-orders/site-service", () => ({ activePolicy: db.policy }));

const office = { userId: "m", companyId: "a", role: "MANAGER" } as const;
const tech = { ...office, role: "TECHNICIAN" } as const;
const point = { latitude: 40, longitude: -3 };
const site = { id: "p", name: "Obra", clientId: "c", _count: { workOrders: 2 },
  siteReference: { ...point, radiusMeters: 80 } };
const start = { id: "s", moment: "START", workOrderId: "w", result: "OUTSIDE",
  expiresAt: new Date(Date.now() + 86400000), occurredAt: new Date("2026-01-02T08:30:00Z"),
  policyRevision: 3, resolution: null, reviewRequestedAt: new Date(), workerId: "privado" };
const end = { ...start, id: "e", moment: "END", result: "COMPATIBLE", reviewRequestedAt: null,
  occurredAt: new Date("2026-01-02T15:00:00Z") };
function request(owner = "a:m", path = "obras/mapa") {
  return new Request("https://example.org/api/" + path, { headers: owner ? { "X-SignaJob-Owner": owner } : {} });
}

beforeEach(() => {
  vi.resetAllMocks();
  db.actor.mockResolvedValue(office);
  db.policy.mockResolvedValue({ revision: 3 });
  db.project.findMany.mockResolvedValue([site, { ...site, id: "p2", siteReference: null }]);
  db.workOrder.findMany.mockImplementation(({ select }) => select.siteChecks ? [{ projectId: "p", siteChecks: [end] },
    { projectId: "p", siteChecks: [{ ...start, workOrderId: "w2" }] }] : []);
  db.workOrderNotice.findMany.mockResolvedValue(["COMPLETED","IN_PROGRESS"].map((status, i) => ({
    id: 2 - i, status, workOrderId: "w", workOrder: { title: "Obra" }, createdAt: new Date(),
  })));
  db.siteCheck.findMany.mockResolvedValue([start, end]);
  db.workOrderNotice.count.mockResolvedValue(2);
});

it("rechaza técnicos, sesiones ausentes y cambios de cuenta antes de consultar obras", async () => {
  for (const actor of [tech, null, { ...office, companyId: "b" }]) {
    db.actor.mockResolvedValue(actor);
    expect((await GET(request())).status).toBe(403);
  }
  db.actor.mockResolvedValue(office);
  expect((await GET(request(""))).status).toBe(403);
  expect(db.project.findMany).not.toHaveBeenCalled();
});

it("filtra obras activas, conserva las no ubicadas y audita la última lectura sin identificar al técnico", async () => {
  const response = await GET(request());
  expect(response.headers.get("Cache-Control")).toContain("no-store");
  const { sites } = await response.json();
  expect(sites).toHaveLength(2);
  expect(sites[0]).toMatchObject({ point, inProgress: 2, check: { moment: "END", result: "COMPATIBLE" } });
  expect(sites[1]).toMatchObject({ point: null, check: null });
  expect(JSON.stringify(sites)).not.toMatch(/privado|workerId|radiusMeters/);
  expect(db.project.findMany.mock.calls[0][0].where).toEqual({ companyId: "a", status: "ACTIVE", client: { companyId: "a" } });
  expect(db.workOrder.findMany.mock.calls[1][0].select.siteChecks.where).toMatchObject({
    worker: { companyId: "a" }, expiresAt: { gt: expect.any(Date) },
  });
  expect(db.sitePrivacyAccess.createMany.mock.calls[0][0].data).toMatchObject([
    { checkId: "e", companyId: "a", actorId: "m", kind: "READ_RESULT" },
  ]);
});

it("sin política activa mantiene el mapa de obras sin consultar resultados", async () => {
  db.policy.mockResolvedValue(null);
  const sites = await activeSites({ ...office, role: "ADMIN" });
  expect(sites[0]).toMatchObject({ point, check: null });
  expect(db.workOrder.findMany).toHaveBeenCalledTimes(1);
  expect(db.workOrder.findMany.mock.calls[0][0].select.siteChecks).toBeUndefined();
  expect(db.sitePrivacyAccess.createMany).not.toHaveBeenCalled();
});

it("incluye partes sueltos abiertos y señala pendientes sin exponer coordenadas propuestas", async () => {
  db.project.findMany.mockResolvedValue([]);
  db.workOrder.findMany.mockResolvedValueOnce([{ id: "w", client: { address: "Prueba" }, status: "IN_PROGRESS",
    title: "Reparación", siteReference: null, siteProposal: { id: "privado", ...point } }])
    .mockResolvedValueOnce([{ id: "w", projectId: null, siteChecks: [start] }]);
  const sites = await activeSites(office);
  expect(sites[0]).toMatchObject({ orderId: "w", pending: true, point: null, inProgress: 1, check: { moment: "START" } });
  expect(JSON.stringify(sites)).not.toMatch(/privado|latitude/);
  expect(db.workOrder.findMany.mock.calls[0][0].where).toMatchObject({
    companyId: "a", projectId: null, status: { in: ["PENDING", "IN_PROGRESS"] },
  });
});

it("asocia inicio y cierre sin generar avisos nuevos ni repetir lecturas en sondeos normales", async () => {
  await listNotices(office);
  await listNotices(tech, undefined, true);
  expect(db.siteCheck.findMany).not.toHaveBeenCalled();
  const response = await inbox(request("a:m", "avisos?detail=1"));
  const { items, unread } = await response.json();
  expect(unread).toBe(2);
  expect(items).toHaveLength(2);
  expect(items[0].check).toMatchObject({ moment: "END", result: "COMPATIBLE" });
  expect(items[1].check).toMatchObject({ moment: "START", result: "OUTSIDE", pending: true });
  expect(db.siteCheck.findMany.mock.calls[0][0].where).toMatchObject({
    worker: { companyId: "a" }, workOrder: { companyId: "a" }, expiresAt: { gt: expect.any(Date) },
    OR: [{ workOrderId: "w", moment: "END" }, { workOrderId: "w", moment: "START" }],
  });
  expect(JSON.stringify(items)).not.toMatch(/latitude|longitude|privado/);
});

it("oculta el resultado descartado y no entrega datos si falla la auditoría", async () => {
  db.siteCheck.findMany.mockResolvedValue([{ ...start, resolution: "DISREGARD" }]);
  const first = await listNotices(office, undefined, true);
  expect(first.items[1].check).toMatchObject({ result: null, pending: false });
  db.sitePrivacyAccess.createMany.mockRejectedValue(new Error("demo"));
  const log = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    expect((await GET(request())).status).toBe(503);
    const page = await listNotices(office, undefined, true);
    expect(page.items[1].check).toBeUndefined();
    expect(page.items).toHaveLength(2);
  } finally { log.mockRestore(); }
});

it("ajusta puntos cercanos, coincidentes y al cruzar el antimeridiano", () => {
  for (const coords of [[point, point], [point, { latitude: 36, longitude: 1 }],
    [{ latitude: 0, longitude: 179.99 }, { latitude: 0, longitude: -179.99 }]]) {
    const points = coords.map(project);
    const view = fit(points, 320, 312);
    for (const p of points) {
      const marker = pixel(p, view, 320, 312);
      expect(marker.x).toBeGreaterThan(40);
      expect(marker.x).toBeLessThan(280);
      expect(marker.y).toBeGreaterThan(40);
      expect(marker.y).toBeLessThan(272);
    }
    expect(scaleBar(view).width).toBeGreaterThan(0);
    expect(scaleBar(view).width).toBeLessThanOrEqual(80);
  }
});

it("solo prepara las teselas de la ventana y respeta los límites del planeta", () => {
  const tiles = visibleTiles({ x: 0, y: 0, zoom: 4 }, 320, 312);
  expect(tiles.map(tile => tile.path)).toEqual(["4/15/0.png", "4/0/0.png"]);
});
