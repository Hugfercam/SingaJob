import { buildBody, contentTypeFor, safeBody } from "./body";
import { enqueue, listQueue, removeFromQueue, type QueuedOperation } from "./outbox";

// Las escrituras nuevas y los reintentos comparten turno, incluso entre pestañas.
let tail = Promise.resolve();
export async function serialized<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return await navigator.locks.request("signajob:outbox", task);
  }
  const next = tail.then(task);
  tail = next.then(() => undefined, () => undefined);
  return next;
}

export function group(url: string) {
  return url.match(/^\/api\/partes\/[^/]+/)?.[0] ?? url;
}

export function pendingStatus(op: QueuedOperation) {
  if (!op.url.endsWith("/estado") || op.body?.kind !== "json") return;
  return (op.body.data as { status?: string }).status;
}

type Outcome =
  | { kind: "confirmed" }
  | { kind: "later" }
  | { kind: "review"; status: number; message: string; errors?: Record<string, string> };

export async function deliver(op: QueuedOperation, replay = false): Promise<Outcome> {
  try {
    const headers = new Headers();
    const type = contentTypeFor(op.body);
    if (type) headers.set("Content-Type", type);
    if (op.owner) headers.set("X-SignaJob-Owner", op.owner);
    if (replay && op.url.endsWith("/estado")) {
      headers.set("X-SignaJob-Queued-At", String(op.createdAt));
    }
    const response = await fetch(op.url, {
      method: op.method, body: buildBody(safeBody(op.url, op.body)), headers,
      credentials: "same-origin", redirect: "error", signal: AbortSignal.timeout?.(30000),
    });
    const data = await response.json().catch(() => null);
    if (response.ok && data?.ok === true) return { kind: "confirmed" };
    const status = response.status;
    if (status >= 500 || [408, 425, 429].includes(status)) return { kind: "later" };
    return {
      kind: "review", status,
      message: status === 401 ? "Vuelve a entrar con la misma cuenta."
        : typeof data?.error === "string" ? data.error : "El servidor no ha confirmado el cambio.",
      errors: data?.errors,
    };
  } catch {
    return { kind: "later" };
  }
}

// Un conflicto detiene únicamente ese parte. Nunca se adelanta su cierre.
export function flushQueue(owner: string, retryId?: string) {
  return serialized(async () => {
    const blocked = new Set<string>();
    const sent: string[] = [];
    const queue = (await listQueue()).filter(op => !op.archived && (!op.owner || op.owner === owner));
    const session = queue.find(op => op.owner && op.issue?.status === 401);
    if (session && session.id !== retryId) return sent;
    for (const op of queue) {
      const key = group(op.url);
      if (blocked.has(key)) continue;
      if ((!op.owner || op.issue) && op.id !== retryId) {
        blocked.add(key);
        continue;
      }
      const result = await deliver({ ...op, owner }, true);
      if (result.kind === "confirmed") {
        await removeFromQueue(op.id);
        sent.push(op.label);
      } else if (result.kind === "review") {
        const { status, message } = result;
        await enqueue({ ...op, issue: { status, message } });
        if (status === 401) break;
        blocked.add(key);
      } else {
        // Si el reintento autorizado ya no da un rechazo, volver a reintentos automáticos.
        if (op.issue && op.owner) await enqueue({ ...op, issue: undefined });
        blocked.add(key);
      }
    }
    return sent;
  });
}

// Apartar el grupo completo evita ejecutar un cierre que dependía del cambio rechazado.
export function archiveGroup(owner: string, id: string) {
  return serialized(async () => {
    const items = (await listQueue()).filter(op => op.owner === owner && !op.archived);
    const failed = items.find(op => op.id === id && op.issue && op.issue.status !== 401);
    if (!failed) return;
    const related = items.filter(op => group(op.url) === group(failed.url));
    await enqueue(...related.map(op => ({ ...op, archived: true })));
  });
}
