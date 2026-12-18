import { beforeEach, expect, it, vi } from "vitest";
import { GET, PUT } from "@/app/api/empresa/geolocalizacion/route";
import { emptyDraft, parseDraft } from "@/lib/site-policy";
import { getWorkOrder } from "@/lib/work-orders/queries";
import { buildAlbaran } from "@/lib/pdf/build";

const f = vi.hoisted(() => ({
  actor: vi.fn(),
  sitePolicy: { findUnique: vi.fn(), createMany: vi.fn(), updateMany: vi.fn() },
  sitePrivacyAccess: { create: vi.fn() },
  workOrder: { findFirst: vi.fn() },
  workOrderLine: { findMany: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => ({
  ...f, $transaction: (fn: (tx: typeof f) => unknown) => fn(f),
}) }));
vi.mock("@/lib/api/auth", async original => ({
  ...await original<typeof import("@/lib/api/auth")>(), getActor: f.actor,
}));

const admin = { userId: "a", companyId: "demo", role: "ADMIN" } as const;
const draft = { ...emptyDraft, start: true, days: 15 };
function request(payload?: unknown, owner = "demo:a") {
  return new Request("https://example.org/api/empresa/geolocalizacion", {
    method: payload ? "PUT" : "GET", headers: owner ? { "X-SignaJob-Owner": owner } : {},
    body: JSON.stringify(payload),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  f.actor.mockResolvedValue(admin);
  f.sitePolicy.createMany.mockResolvedValue({ count: 1 });
  f.sitePolicy.updateMany.mockResolvedValue({ count: 1 });
});

it("solo admite administración de la cuenta actual", async () => {
  for (const actor of [null, { ...admin, role: "MANAGER" }, { ...admin, role: "TECHNICIAN" },
    { ...admin, companyId: "otra" }, { ...admin, userId: "b" }]) {
    f.actor.mockResolvedValue(actor);
    expect((await GET(request())).status).toBe(403);
    expect((await PUT(request({ draft, revision: 0 }))).status).toBe(403);
  }
  expect(f.sitePolicy.findUnique).not.toHaveBeenCalled();
  expect(f.sitePolicy.createMany).not.toHaveBeenCalled();
});

it("lee un borrador vacío sin caché y audita la consulta sin guardar el texto", async () => {
  const response = await GET(request());
  expect(response.headers.get("Cache-Control")).toContain("no-store");
  expect(await response.json()).toEqual({ draft: emptyDraft, revision: 0 });
  expect(f.sitePolicy.findUnique.mock.calls[0][0].where).toEqual({ companyId: "demo" });
  expect(f.sitePrivacyAccess.create).toHaveBeenCalledWith({ data: {
    companyId: "demo", actorId: "a", kind: "READ_DRAFT", revision: 0, expiresAt: expect.any(Date),
  } });
});

it("no acepta activación, empresa externa, ubicación ni plazos inválidos", async () => {
  for (const extra of [{ enabled: true }, { companyId: "otra" }, { location: {} }]) {
    expect((await PUT(request({ draft, revision: 0, ...extra }))).status).toBe(400);
    expect(parseDraft({ ...draft, ...extra })).toBeNull();
  }
  for (const days of [0, -1, 0.1, "10", 10000]) expect(parseDraft({ ...draft, days })).toBeNull();
  expect(f.sitePolicy.createMany).not.toHaveBeenCalled();
});

it("versiona el borrador sin activar y rechaza escrituras obsoletas", async () => {
  expect(await (await PUT(request({ draft, revision: 0 }))).json()).toEqual({ revision: 1 });
  expect(f.sitePolicy.createMany.mock.calls[0][0].data).toEqual([{ companyId: "demo", draft }]);
  expect(await (await PUT(request({ draft, revision: 1 }))).json()).toEqual({ revision: 2 });
  expect(f.sitePolicy.updateMany.mock.calls[0][0].where).toEqual({ companyId: "demo", revision: 1, enabled: false });
  f.sitePolicy.updateMany.mockResolvedValue({ count: 0 });
  expect((await PUT(request({ draft, revision: 1 }))).status).toBe(409);
  expect(f.sitePrivacyAccess.create).toHaveBeenCalledTimes(2);
});

it("si falla la auditoría no entrega el borrador", async () => {
  f.sitePolicy.findUnique.mockResolvedValue({ draft, revision: 2 });
  f.sitePrivacyAccess.create.mockRejectedValue(new Error("demo"));
  expect((await GET(request())).status).toBe(503);
});

it("la ficha y el albarán compartido por correo y descarga excluyen coordenadas históricas", async () => {
  f.workOrder.findFirst.mockResolvedValue({
    id: "p", title: "Demo", status: "COMPLETED", fieldsSnapshot: [], values: {},
    attachments: [], client: { id: "c", name: "Prueba" }, company: { name: "Demo" },
    startLatitude: 12.34567, startLongitude: 34.56789, endLatitude: 12.34567, endLongitude: 34.56789,
  });
  f.workOrderLine.findMany.mockResolvedValue([]);
  const detail = await getWorkOrder("demo", "p", admin);
  const pdf = await buildAlbaran({ companyId: "demo", viewer: admin, workOrderId: "p" });
  expect(pdf?.data.title).toBe("Demo");
  expect(detail?.id).toBe("p");
  expect(JSON.stringify([detail, pdf, f.workOrder.findFirst.mock.calls])).not.toMatch(/GPS|latitude|longitude|coordinates|12\.34567/i);
});
