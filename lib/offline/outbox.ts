import { safeBody } from "./body";

/** IndexedDB conserva las operaciones, incluidos los adjuntos, entre recargas. */

const DB_NAME = "signajob-offline";
const STORE = "outbox";
const VERSION = 1;

export type QueuedBody =
  | { kind: "json"; data: unknown }
  | { kind: "form"; entries: { name: string; value: string | Blob }[] };

export type QueuedOperation = {
  id: string;
  url: string;
  method: "POST" | "DELETE";
  body: QueuedBody | null;
  createdAt: number;
  label: string;
  // Los registros anteriores a 11.1 no tienen propietario conocido.
  owner?: string;
  issue?: { status: number; message: string };
  archived?: boolean;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Este navegador no soporta IndexedDB."));
      return;
    }

    const request = indexedDB.open(DB_NAME, VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function currentOwner() {
  const owner = document.querySelector<HTMLElement>("[data-offline-owner]")?.dataset.offlineOwner;
  if (!owner) throw new Error("No se pudo identificar la cuenta.");
  return owner;
}

export async function enqueue(...operations: QueuedOperation[]): Promise<void> {
  const db = await openDb();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    for (const operation of operations) store.put({ ...operation, body: safeBody(operation.url, operation.body) });
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  }).finally(() => db.close());

  notifyChange();
}

export async function listQueue(): Promise<QueuedOperation[]> {
  const db = await openDb();

  const items = await new Promise<QueuedOperation[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).getAll();
    tx.oncomplete = () => resolve(request.result as QueuedOperation[]);
    tx.onabort = () => reject(tx.error);
    request.onerror = () => reject(request.error);
  }).finally(() => db.close());

  return items.sort((a, b) => a.createdAt - b.createdAt);
}

export async function removeFromQueue(id: string): Promise<void> {
  const db = await openDb();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  }).finally(() => db.close());

  notifyChange();
}

function notifyChange() {
  window.dispatchEvent(new Event("signajob:outbox"));
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("signajob:outbox");
    channel.postMessage("refresh");
    channel.close();
  }
}

export function newOperationId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `op_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}
