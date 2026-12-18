import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { QueuedOperation } from "@/lib/offline/outbox";
import { matchesSender } from "@/lib/offline/owner";
import { submit } from "@/lib/offline/submit";
import { archiveGroup, flushQueue } from "@/lib/offline/sync";

const owner = "demo:tech";
const items = new Map<string, QueuedOperation>();
const fetchMock = vi.fn();
vi.mock("@/lib/offline/outbox", () => ({
  currentOwner: () => owner,
  newOperationId: () => "new",
  listQueue: async () => Array.from(items.values()),
  enqueue: async (...ops: QueuedOperation[]) => ops.forEach(op => items.set(op.id, op)),
  removeFromQueue: async (id: string) => items.delete(id),
}));

function add(id: string, url: string, account: string | null = owner) {
  items.set(id, {
    id, url, owner: account ?? undefined, label: id, createdAt: items.size,
    method: "POST", body: { kind: "json", data: { operationId: id } },
  });
}

function reply(status: number) {
  return Response.json({ ok: status === 200, error: "Revisar" }, { status });
}

beforeEach(() => {
  items.clear();
  fetchMock.mockReset().mockImplementation(async () => reply(200));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("navigator", { onLine: true });
});

afterEach(() => { vi.unstubAllGlobals(); });

it("una sesión caducada pausa toda la cuenta hasta reintentar", async () => {
  add("a", "/api/partes/a/estado");
  add("b", "/api/jornada");
  fetchMock.mockResolvedValueOnce(reply(401));
  await flushQueue(owner);
  expect(items.get("a")?.issue?.status).toBe(401);
  expect(await flushQueue(owner)).toEqual([]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(await flushQueue(owner, "a")).toEqual(["a", "b"]);
  expect(items.size).toBe(0);
});

it.each([400, 403, 404, 409, 413, 422])("conserva el rechazo %i y retiene el cierre, sin bloquear otra obra", async status => {
  add("photo", "/api/partes/a/adjuntos");
  add("close", "/api/partes/a/estado");
  add("other", "/api/partes/b/valores");
  fetchMock.mockResolvedValueOnce(reply(status));
  expect(await flushQueue(owner)).toEqual(["other"]);
  expect(items.get("photo")?.issue?.status).toBe(status);
  expect(await flushQueue(owner)).toEqual([]);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(await flushQueue(owner, "photo")).toEqual(["photo", "close"]);
});

it.each([408, 429, 503])("reintenta %i con el identificador original y sin adelantar nuevas escrituras", async status => {
  add("a", "/api/partes/a/lineas");
  fetchMock.mockResolvedValueOnce(reply(status));
  await flushQueue(owner);
  expect(await submit({ url: "/api/partes/a/estado", label: "fin" })).toEqual({ status: "queued" });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(await flushQueue(owner)).toEqual(["a", "fin"]);
  expect(fetchMock.mock.calls[0][1].body).toBe(fetchMock.mock.calls[1][1].body);
});

it("no confunde una página HTML con confirmación", async () => {
  add("a", "/api/jornada");
  fetchMock.mockResolvedValueOnce(new Response("<html>login</html>"));
  expect(await flushQueue(owner)).toEqual([]);
  expect(items.get("a")?.issue).toBeDefined();
});

it("serializa dos reintentos simultáneos", async () => {
  add("a", "/api/jornada");
  await Promise.all([flushQueue(owner), flushQueue(owner)]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("aísla otras sesiones y no reproduce automáticamente registros antiguos", async () => {
  add("a", "/api/partes/a/estado", "demo:other");
  add("b", "/api/jornada", null);
  await flushQueue(owner);
  expect(fetchMock).not.toHaveBeenCalled();
  expect(items.size).toBe(2);
  const req = new Request("https://example.org", { headers: { "X-SignaJob-Owner": owner } });
  expect(matchesSender(req, { companyId: "demo", userId: "other" })).toBe(false);
  expect(matchesSender(req, { companyId: "demo", userId: "tech" })).toBe(true);
});

it("mantiene copias del grupo apartado y nunca envía el cierre asociado", async () => {
  add("a", "/api/partes/a/valores");
  add("b", "/api/partes/a/estado");
  fetchMock.mockResolvedValueOnce(reply(409));
  await flushQueue(owner);
  await archiveGroup(owner, "a");
  expect(await flushQueue(owner)).toEqual([]);
  expect(items.size).toBe(2);
  expect(items.get("b")?.archived).toBe(true);
});

it("conserva una escritura nueva si caduca la sesión y respeta los errores de formulario", async () => {
  fetchMock.mockResolvedValueOnce(reply(400)).mockResolvedValueOnce(reply(401));
  const input = { url: "/api/partes/a/valores", label: "campos" };
  expect(await submit(input)).toMatchObject({ status: "rejected", error: "Revisar" });
  expect(await submit(input)).toEqual({ status: "queued" });
  expect(items.get("new")?.issue?.status).toBe(401);
});

it("no comunica éxito al perder la red y permite recuperar la operación", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("sin conexión"));
  expect(await submit({ url: "/api/jornada", label: "entrada" })).toEqual({ status: "queued" });
  expect(items.get("new")?.owner).toBe(owner);
  expect(await flushQueue(owner)).toEqual(["entrada"]);
});

it("impide dos cierres y nuevas escrituras tras un cierre pendiente", async () => {
  vi.stubGlobal("navigator", { onLine: false });
  const input = {
    url: "/api/partes/a/estado", label: "fin",
    body: { kind: "json" as const, data: { status: "COMPLETED" } },
  };
  expect(await submit(input)).toEqual({ status: "queued" });
  expect(await submit(input)).toMatchObject({ status: "rejected" });
  expect(await submit({ url: "/api/partes/a/valores", label: "campos" })).toMatchObject({ status: "rejected" });
  expect(fetchMock).not.toHaveBeenCalled();
});

it("un fallo temporal al revisar un rechazo admite reintentos automáticos", async () => {
  add("a", "/api/partes/a/estado");
  fetchMock.mockResolvedValueOnce(reply(409)).mockResolvedValueOnce(reply(503));
  await flushQueue(owner);
  await flushQueue(owner, "a");
  expect(items.get("a")?.issue).toBeUndefined();
  expect(await flushQueue(owner)).toEqual(["a"]);
});

it("adjunta la hora local al reproducir un estado desde la cola", async () => {
  add("a", "/api/partes/a/estado");
  await flushQueue(owner);
  expect(fetchMock.mock.calls[0][1].headers.get("X-SignaJob-Queued-At")).toBe("0");
});

it("reenvía solo el estado de partes antiguos y mantiene Jornada independiente", async () => {
  const location = { latitude: 1, longitude: 2 };
  add("p", "/api/partes/p/estado");
  add("j", "/api/jornada");
  items.get("p")!.body = { kind: "json", data: { status: "IN_PROGRESS", location } };
  items.get("j")!.body = { kind: "json", data: { location } };
  await flushQueue(owner);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ status: "IN_PROGRESS" });
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ location });
});
