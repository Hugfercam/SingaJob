"use client";

import { useRouter } from "next/navigation";
import {
  createContext, useCallback, useContext, useEffect, useRef, useState,
  useSyncExternalStore, type ReactNode,
} from "react";

import { Button } from "@/components/ui/primitives";
import { listQueue, type QueuedOperation } from "@/lib/offline/outbox";
import { archiveGroup, flushQueue, group } from "@/lib/offline/sync";

const Queue = createContext<{
  owner: string;
  items: QueuedOperation[];
  ready: boolean;
  unavailable: boolean;
  refresh: () => Promise<void>;
}>({ owner: "", items: [], ready: true, unavailable: false, refresh: async () => {} });

export function useQueueReady() {
  return useContext(Queue).ready;
}

export function usePending(url: string) {
  const { items, owner } = useContext(Queue);
  return items.filter(op => op.owner === owner && !op.archived && op.url === url);
}

export function OfflineProvider({ owner, children }: { owner: string; children: ReactNode }) {
  const router = useRouter();
  const [items, setItems] = useState<QueuedOperation[]>([]);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const version = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++version.current;
    try {
      const records = await listQueue();
      if (version.current !== current) return;
      setItems(records.filter(op => !op.owner || op.owner === owner));
      setUnavailable(false);
    } catch {
      setUnavailable(true);
    } finally {
      setReady(true);
    }
  }, [owner]);

  useEffect(() => {
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("signajob:outbox") : null;
    if (channel) channel.onmessage = () => {
      void refresh();
      router.refresh();
    };
    window.addEventListener("signajob:outbox", refresh);
    const timer = window.setTimeout(refresh, 0);
    return () => {
      window.clearTimeout(timer);
      channel?.close();
      window.removeEventListener("signajob:outbox", refresh);
    };
  }, [refresh, router]);

  return (
    <Queue.Provider value={{ owner, items, ready, unavailable, refresh }}>
      <div className="min-w-0" data-offline-owner={owner}>{children}</div>
    </Queue.Provider>
  );
}

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function download(op: QueuedOperation) {
  const file = op.body?.kind === "form" && op.body.entries.find(entry => entry.name === "file")?.value;
  const blob = file instanceof Blob ? file : new Blob([JSON.stringify(op, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file instanceof File ? file.name : "cambio-local.json";
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export function OfflineIndicator() {
  const router = useRouter();
  const { owner, items, unavailable, refresh } = useContext(Queue);
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const dialog = useRef<HTMLDialogElement>(null);
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const pending = items.filter(op => !op.archived);
  const session = pending.find(op => op.issue?.status === 401 && op.owner);
  const review = pending.some(op => !op.owner || op.issue);

  const sync = useCallback(async (retryId?: string, manual = false) => {
    if (!navigator.onLine || running.current) return;
    running.current = true;
    setBusy(true);
    if (manual) setConfirmed([]);
    try {
      const sent = await flushQueue(owner, retryId);
      setError(false);
      if (sent.length) {
        setConfirmed(sent);
        router.refresh();
      }
    } catch {
      setError(true);
    } finally {
      await refresh();
      setBusy(false);
      running.current = false;
    }
  }, [owner, refresh, router]);

  useEffect(() => {
    const run = () => { if (!document.hidden) void sync(); };
    const initial = window.setTimeout(run, 0);
    window.addEventListener("online", run);
    document.addEventListener("visibilitychange", run);
    const interval = window.setInterval(run, 30000);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    return () => {
      window.removeEventListener("online", run);
      document.removeEventListener("visibilitychange", run);
      window.clearInterval(interval);
      window.clearTimeout(initial);
    };
  }, [sync]);

  useEffect(() => {
    if (!confirmed.length) return;
    const timer = window.setTimeout(() => setConfirmed([]), 8000);
    return () => window.clearTimeout(timer);
  }, [confirmed]);

  async function archive(id: string) {
    if (!window.confirm("Se apartarán TODOS los cambios pendientes de este parte o jornada, incluido el cierre. Quedarán como copias locales sin enviar. ¿Continuar?")) return;
    try {
      await archiveGroup(owner, id);
      await refresh();
      router.refresh();
    } catch {
      setError(true);
    }
  }

  const warning = unavailable || error;
  const visible = warning || !online || items.length > 0 || confirmed.length > 0;
  const summary = warning ? "Revisa el almacenamiento local"
    : session ? "Vuelve a iniciar sesión"
    : review ? "Cambios por revisar"
    : !online ? "Sin conexión"
    : pending.length ? "Cambios pendientes"
    : confirmed.length ? "Cambios confirmados" : "Copias locales";

  return (
    <>
      {visible && (
        <div className="flex items-center justify-between gap-2 border-t border-line bg-paper px-4 py-1 text-sm lg:px-10">
          <span role="status" className={warning || review || !online || pending.length ? "text-warn" : "text-accent-ink"}>
            {summary}{pending.length > 0 && ` · ${pending.length}`}
          </span>
          <button type="button" className="tap shrink-0 font-semibold text-brand" onClick={() => dialog.current?.showModal()}>
            Ver detalles
          </button>
        </div>
      )}
      <dialog ref={dialog} aria-label="Sincronización"
        className="m-auto max-h-[85dvh] w-[min(94vw,30rem)] rounded-card bg-paper p-4 text-ink backdrop:bg-brand/60">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold">Sincronización</h2>
          <Button type="button" variant="ghost" size="sm" onClick={() => dialog.current?.close()}>Cerrar</Button>
        </div>
        {warning && <p role="alert">No se pudo comprobar el almacenamiento. No borres los datos de la aplicación.</p>}
        {!online && <p>Sin conexión. Los cambios pendientes se conservan aquí.</p>}
        {session && <a className="tap flex items-center font-bold text-brand underline" href="/login">Entrar con la misma cuenta</a>}
        {confirmed.length > 0 && <p role="status" className="my-2 text-sm text-accent-ink">Confirmado · {confirmed.join(", ")}</p>}
        {!items.length && !warning && <p>No hay cambios pendientes.</p>}
        {online && !review && (pending.length > 0 || warning) && (
          <Button type="button" disabled={busy} onClick={() => void sync(undefined, true)}>
            {busy ? "Sincronizando…" : "Reintentar"}
          </Button>
        )}
        {items.length > 0 && <p className="mt-2 text-xs text-ink-soft">Las copias pueden incluir datos privados. Descárgalas solo en un dispositivo de confianza.</p>}
        <ul className="mt-3 grid gap-2">
          {items.map(op => {
            const first = pending.find(item => group(item.url) === group(op.url));
            const waiting = !op.archived && first?.id !== op.id;
            const part = group(op.url).split("/")[3];
            return (
              <li key={op.id} className="rounded-control border border-line bg-surface p-3 text-sm wrap-anywhere">
                <p className="font-bold first-letter:uppercase">{op.owner ? op.label : "Cambio de una versión anterior"}</p>
                <p className="text-xs text-ink-soft">{new Date(op.createdAt).toLocaleString("es-ES")}{!op.owner && ` · ${op.label}`}</p>
                {op.owner && part && <a className="font-semibold text-brand underline" href={`/partes/${part}`}>Parte · {part.slice(-8)}</a>}
                <p className="my-2 text-warn">
                  {op.archived ? "Copia local apartada. No se enviará."
                    : waiting ? "En espera de un cambio anterior."
                    : !op.owner ? "Autor desconocido. Confirma solo si reconoces este cambio por su fecha y tipo."
                    : op.issue?.message ?? "Pendiente de confirmación."}
                </p>
                <div className="flex flex-wrap gap-2">
                  {!waiting && !op.archived && online && (review || op.issue) && (!session || session.id === op.id) && (
                    <Button type="button" size="sm" disabled={busy} onClick={() => {
                      if (op.owner || window.confirm("Este cambio antiguo no identifica al autor. ¿Confirmas que es tuyo y deseas enviarlo con esta cuenta?")) void sync(op.id, true);
                    }}>{busy ? "Sincronizando…" : "Reintentar cambio"}</Button>
                  )}
                  {op.owner && <Button type="button" size="sm" variant="secondary" onClick={() => download(op)}>Descargar copia</Button>}
                  {op.owner && !op.archived && op.issue && op.issue.status !== 401 && (
                    <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void archive(op.id)}>Apartar grupo</Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </dialog>
    </>
  );
}
