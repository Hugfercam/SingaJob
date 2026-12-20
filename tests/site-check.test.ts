import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/partes/[id]/verificacion/route";
import { PUT } from "@/app/api/obras/[id]/referencia/route";
import { PUT as saveLocation, GET as readLocation } from "@/app/api/partes/[id]/referencia/route";
import { safeBody } from "@/lib/offline/body";
import { emptyDraft } from "@/lib/site-policy";
import { proximity, readOnce, validReference } from "@/lib/work-orders/site-check";
import { activePolicy, saveCheck, siteFor } from "@/lib/work-orders/site-service";

const db = vi.hoisted(() => ({
  actor: vi.fn(),
  sitePolicy: { findUnique: vi.fn() },
  siteCheck: { createMany: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), findMany: vi.fn() },
  sitePrivacyAccess: { create: vi.fn(), createMany: vi.fn() },
  siteReference: { create: vi.fn(), update: vi.fn() },
  siteProposal: { create: vi.fn(), delete: vi.fn() },
  workOrderReference: { create: vi.fn(), update: vi.fn() },
  workOrder: { findFirst: vi.fn() }, project: { findFirst: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => ({ ...db, $transaction: (fn: (tx: typeof db) => unknown) => fn(db) }) }));
vi.mock("@/lib/api/auth", async original => ({
  ...await original<typeof import("@/lib/api/auth")>(), getActor: db.actor,
}));

const technician = { userId: "t", role: "TECHNICIAN", companyId: "demo" } as const;
const ctx = { params: Promise.resolve({ id: "p" }) };
const site = { latitude: 0, longitude: 0, radiusMeters: 100 };
const now = Date.parse("2026-12-01T10:00:00Z");
const reference = { ...site, validatedAt: new Date(now - 10000) };
const check = { occurredAt: now, referenceAt: now - 10000, result: "COMPATIBLE", revision: 3 };
const draft = { ...emptyDraft, purpose: "a", basis: "b", alternative: "c", risk: "d", contact: "e",
  information: "f", retention: "g", days: 2, start: true, end: false };
const policy = { enabled: true, draft, revision: 3 };
const order = { status: "PENDING", project: { companyId: "demo", siteReference: reference } };
function request(payload?: object, query = "", owner = "demo:t") {
  return new Request("https://example.org/api/partes/p/verificacion" + query, {
    method: payload ? "POST" : "GET", headers: { "X-SignaJob-Owner": owner },
    body: JSON.stringify(payload),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  db.actor.mockResolvedValue(technician);
  db.sitePolicy.findUnique.mockResolvedValue(policy);
  db.workOrder.findFirst.mockResolvedValue(order);
});
afterEach(() => { vi.unstubAllGlobals(); });

const loose = { clientId: "c", client: { address: "Calle de prueba" }, projectId: null,
  siteReference: null, siteProposal: null, status: "IN_PROGRESS" };
const location = { ...site, previous: null, projectId: null, confirmed: true, action: "propose" };

it("solo admite la propuesta del técnico asignado sin guardar la lectura ni permitirle validar", async () => {
  db.workOrder.findFirst.mockResolvedValue(loose);
  expect((await saveLocation(request({ ...location, action: "validate" }), ctx)).status).toBe(403);
  expect((await saveLocation(request({ ...location, accuracy: 10, worker: "x" }), ctx)).status).toBe(200);
  expect(db.workOrder.findFirst.mock.calls[0][0].where).toMatchObject({
    companyId: "demo", client: { companyId: "demo" }, assignedToId: "t", status: { in: ["PENDING", "IN_PROGRESS"] },
  });
  expect(db.siteProposal.create).toHaveBeenCalledWith({ data: { ...site, workOrderId: "p" } });
  expect(db.workOrderReference.create).not.toHaveBeenCalled();
  db.workOrder.findFirst.mockResolvedValue(null);
  expect((await saveLocation(request(location), ctx)).status).toBe(403);
  expect((await readLocation(request(undefined, "", "otra:t"), ctx)).status).toBe(403);
});

it("una obra comparte el punto entre partes y oculta la propuesta a otros técnicos", async () => {
  db.workOrder.findFirst.mockResolvedValue({ ...loose, projectId: "obra" });
  db.project.findFirst.mockResolvedValue({ siteReference: reference, siteProposal: { id: "pendiente", ...site } });
  const res = await readLocation(request(), ctx);
  expect(res.headers.get("Cache-Control")).toContain("no-store");
  expect(await res.json()).toMatchObject({ proposal: null, pending: true, projectId: "obra" });
  expect(db.project.findFirst.mock.calls[0][0].where).toMatchObject({ clientId: "c", companyId: "demo", id: "obra" });
  expect((await saveLocation(request(location), ctx)).status).toBe(409);
  db.project.findFirst.mockResolvedValue({ siteReference: null });
  expect((await saveLocation(request({ ...location, projectId: "obra" }), ctx)).status).toBe(200);
  expect(db.siteProposal.create).toHaveBeenCalledWith({ data: { ...site, projectId: "obra" } });
});

it("el encargado revisa una propuesta de parte suelto sin publicar versiones antiguas", async () => {
  db.actor.mockResolvedValue({ ...technician, role: "MANAGER" });
  db.workOrder.findFirst.mockResolvedValue({ ...loose, siteProposal: { id: "v", ...site } });
  const payload = { ...location, action: "validate", proposalId: "v" };
  expect((await saveLocation(request({ ...payload, proposalId: "anterior" }), ctx)).status).toBe(409);
  expect((await saveLocation(request({ ...payload, radiusMeters: 0 }), ctx)).status).toBe(400);
  expect(db.siteProposal.delete).not.toHaveBeenCalled();
  expect((await saveLocation(request(payload), ctx)).status).toBe(200);
  expect(db.workOrderReference.create.mock.calls[0][0].data).toMatchObject({ workOrderId: "p", ...site });
  expect(db.siteProposal.delete).toHaveBeenCalledWith({ where: { id: "v" } });
  expect(db.siteReference.create).not.toHaveBeenCalled();
});

it("tras el cierre solo permite a oficina descartar la propuesta pendiente", async () => {
  db.actor.mockResolvedValue({ ...technician, role: "MANAGER" });
  db.workOrder.findFirst.mockResolvedValue({ ...loose, status: "COMPLETED", siteProposal: { id: "v", ...site } });
  expect((await saveLocation(request({ ...location, action: "validate", proposalId: "v" }), ctx)).status).toBe(403);
  expect((await saveLocation(request({ ...location, action: "reject", proposalId: "v" }), ctx)).status).toBe(200);
  expect(db.workOrderReference.create).not.toHaveBeenCalled();
});

it("una propuesta nunca sustituye a la referencia validada en una comprobación", async () => {
  db.workOrder.findFirst.mockResolvedValue({ ...loose, siteProposal: site });
  expect((await siteFor(technician, "p"))?.ref).toBeNull();
  db.workOrder.findFirst.mockResolvedValue({ ...loose, siteReference: reference });
  expect((await siteFor(technician, "p"))?.ref).toEqual(reference);
});

it("aplica el margen de precisión y descarta lecturas antiguas o inválidas", () => {
  const result = (latitude: number, accuracy: number, timestamp = now) =>
    proximity(site, { coords: { latitude, longitude: 0, accuracy }, timestamp }, now);
  expect(result(0, 5)).toBe("COMPATIBLE");
  expect(result(0.003, 5)).toBe("OUTSIDE");
  expect(result(0, 100)).toBe("INCONCLUSIVE");
  expect(result(0.0009, 20)).toBe("INCONCLUSIVE");
  expect(result(0.003, 400)).toBe("INCONCLUSIVE");
  expect(result(0, 5, now - 30001)).toBe("INCONCLUSIVE");
  expect(result(0, 0)).toBe("INCONCLUSIVE");
  expect(result(100, 5)).toBe("INCONCLUSIVE");
  expect(validReference({ ...site, radiusMeters: -1 })).toBe(false);
});

it("resuelve la denegación sin reintentar ni bloquear el parte", async () => {
  const getCurrentPosition = vi.fn((_ok, fail) => fail());
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } });
  expect(await readOnce(site)).toBe("UNVERIFIED");
  expect(getCurrentPosition).toHaveBeenCalledOnce();
});

it("la cola conserva hora y resultado, sin posición, precisión ni texto libre", () => {
  const body = safeBody("/api/partes/p/estado", { kind: "json", data: {
    status: "IN_PROGRESS", location: site, check: { ...check, ...site, accuracy: 3, notes: "dato" },
  } });
  expect(body).toEqual({ kind: "json", data: { status: "IN_PROGRESS", check } });
});

it("exige política habilitada, completa y específica del momento", async () => {
  db.sitePolicy.findUnique.mockResolvedValueOnce({ ...policy, enabled: false })
    .mockResolvedValueOnce({ ...policy, draft: emptyDraft });
  expect(await activePolicy("demo")).toBeNull();
  expect(await activePolicy("demo")).toBeNull();
  expect((await GET(request(undefined, "?moment=END"), ctx)).status).toBe(403);
  expect(db.workOrder.findFirst).not.toHaveBeenCalled();
  await saveCheck(technician, "p", "COMPLETED", check, new Date(now));
  expect(db.siteCheck.createMany).not.toHaveBeenCalled();
});

it("comprueba cuenta, asignación, empresa y momento antes de entregar la referencia", async () => {
  expect((await GET(request(undefined, "?moment=START", "otro:t"), ctx)).status).toBe(403);
  const read = () => GET(request(undefined, "?moment=START"), ctx);
  expect(await (await read()).json()).toEqual({ revision: 3, reference: { ...site, referenceAt: check.referenceAt } });
  expect(db.workOrder.findFirst.mock.calls[0][0].where).toEqual({ id: "p", assignedToId: "t", companyId: "demo" });
  db.workOrder.findFirst.mockResolvedValueOnce({ ...order, project: { ...order.project, companyId: "otra" } });
  expect((await (await read()).json()).reference).toBeNull();
  db.workOrder.findFirst.mockResolvedValueOnce(null);
  expect((await read()).status).toBe(403);
});

it("usa la hora original tras reconectar sin volver a ubicar y respeta la caducidad", async () => {
  await saveCheck(technician, "p", "IN_PROGRESS", check, new Date(now + 600000));
  expect(db.siteCheck.createMany).toHaveBeenCalledWith({ skipDuplicates: true, data: [{
    workOrderId: "p", workerId: "t", policyRevision: 3, moment: "START",
    occurredAt: new Date(now), expiresAt: new Date(now + 2 * 86400000), result: "COMPATIBLE",
  }] });
  await saveCheck(technician, "p", "IN_PROGRESS", check, new Date(now + 3 * 86400000));
  await saveCheck(technician, "p", "IN_PROGRESS", { ...check, revision: 2 }, new Date(now));
  expect(db.siteCheck.createMany).toHaveBeenCalledOnce();
});

it("degrada a sin verificar si cambia o falta la referencia", async () => {
  db.workOrder.findFirst.mockResolvedValueOnce({ ...order, project: null });
  await saveCheck(technician, "p", "IN_PROGRESS", check, new Date(now));
  await saveCheck(technician, "p", "IN_PROGRESS", { ...check, referenceAt: now - 3000 }, new Date(now));
  for (const [args] of db.siteCheck.createMany.mock.calls) expect(args.data[0].result).toBe("UNVERIFIED");
  expect(db.siteCheck.createMany).toHaveBeenCalledTimes(2);
});

it("limita la validación a oficina, con confirmación y control de versión", async () => {
  const payload = { ...site, previous: null, confirmed: true };
  expect((await PUT(request(payload), ctx)).status).toBe(403);
  db.actor.mockResolvedValue({ ...technician, role: "ADMIN" });
  db.project.findFirst.mockResolvedValue({ id: "p", siteReference: null });
  expect((await PUT(request({ ...payload, confirmed: false }), ctx)).status).toBe(400);
  expect((await PUT(request({ ...payload, previous: "old" }), ctx)).status).toBe(409);
  expect((await PUT(request(payload), ctx)).status).toBe(200);
  expect(db.project.findFirst.mock.calls[0][0].where).toMatchObject({ companyId: "demo", id: "p" });
});

it("filtra las consultas por trabajador y caducidad y registra cada acceso", async () => {
  db.siteCheck.findMany.mockResolvedValue([{ id: "q", expiresAt: new Date(Date.now() + 60000), policyRevision: 3, result: "OUTSIDE" }]);
  const response = await GET(request(), ctx);
  expect(response.headers.get("Cache-Control")).toContain("no-store");
  expect(db.siteCheck.findMany.mock.calls[0][0].where).toMatchObject({
    workerId: "t", workOrderId: "p", workOrder: { companyId: "demo", assignedToId: "t" },
    expiresAt: { gt: expect.any(Date) },
  });
  expect(db.sitePrivacyAccess.createMany.mock.calls[0][0].data[0]).toMatchObject({ checkId: "q", kind: "READ_RESULT" });
});

it("separa la solicitud del técnico de la decisión de oficina sin cambiar el parte", async () => {
  db.siteCheck.findFirst.mockResolvedValue({ id: "q", expiresAt: new Date(Date.now() + 60000), policyRevision: 3 });
  db.siteCheck.updateMany.mockResolvedValue({ count: 1 });
  const post = (values: object) => POST(request({ id: "q", ...values }), ctx);
  expect((await post({ resolution: "CONFIRM" })).status).toBe(400);
  expect((await post({ reason: "INDOORS" })).status).toBe(200);
  db.actor.mockResolvedValue({ ...technician, role: "MANAGER" });
  expect((await post({ resolution: "DISREGARD" })).status).toBe(200);
  const [tech, office] = db.siteCheck.updateMany.mock.calls.map(([args]) => args);
  expect(tech.where).toMatchObject({ workerId: "t", reviewRequestedAt: null });
  expect(office.where).toMatchObject({ reviewRequestedAt: { not: null }, reviewedAt: null });
  expect(office.data).toEqual({ resolution: "DISREGARD", reviewedAt: expect.any(Date) });
});

it("permite preparar solo el cierre y evita convertir en evidencia una hora futura", async () => {
  db.sitePolicy.findUnique.mockResolvedValue({ ...policy, draft: { ...draft, start: false, end: true } });
  db.workOrder.findFirst.mockResolvedValue({ ...order, status: "IN_PROGRESS" });
  expect((await GET(request(undefined, "?moment=END"), ctx)).status).toBe(200);
  expect((await GET(request(undefined, "?moment=START"), ctx)).status).toBe(403);
  await saveCheck(technician, "p", "COMPLETED", { ...check, occurredAt: now + 60000 }, new Date(now));
  expect(db.siteCheck.createMany.mock.calls[0][0].data[0]).toMatchObject({
    moment: "END", result: "UNVERIFIED", occurredAt: new Date(now),
  });
});
