"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { CheckSummary } from "@/components/work-orders/check-summary";
import type { Inbox } from "@/lib/work-orders/notices";

const date = new Intl.DateTimeFormat("es-ES", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});

export function NoticeBell({ owner, technician }: { owner: string; technician?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const latest = useRef<number | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [older, setOlder] = useState<Inbox | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const update = useCallback(async (before?: number, latestPage = false) => {
    activeRequest.current?.abort();
    const request = new AbortController();
    activeRequest.current = request;
    const timeout = window.setTimeout(() => request.abort(), 15000);
    try {
      const url = new URL("/api/avisos", window.location.origin);
      if (before) url.searchParams.set("before", String(before));
      if (!technician && dialog.current?.open && (before || latestPage || !scroll.current?.dataset.older)) {
        url.searchParams.set("detail", "1");
      }
      const response = await fetch(url, {
        cache: "no-store", signal: request.signal, headers: { "X-SignaJob-Owner": owner },
      });
      if (request !== activeRequest.current) return;
      if (response.status === 403 || response.status === 401) {
        setInbox(null);
        setOlder(null);
        latest.current = null;
        setError("La sesión ha cambiado. Vuelve a abrir la aplicación.");
        return;
      }
      if (!response.ok) throw new Error();
      const page: Inbox = await response.json();
      if (request !== activeRequest.current) return;
      setError("");
      if (before) {
        setOlder(page);
        scroll.current?.scrollTo(0, 0);
      } else {
        const first = page.items[0]?.id ?? 0;
        if (latest.current !== null && first > latest.current && path === "/panel") {
          router.refresh();
        }
        latest.current = first;
        setInbox(page);
      }
    } catch {
      if (request === activeRequest.current) setError("No se pudieron actualizar los avisos. Revisa la conexión.");
    } finally {
      window.clearTimeout(timeout);
      if (request === activeRequest.current) {
        activeRequest.current = null;
        setLoadingMore(false);
      }
    }
  }, [owner, path, router, technician]);

  useEffect(() => {
    const run = () => {
      if (!document.hidden && navigator.onLine && !activeRequest.current) void update();
    };
    let disposed = false;
    const openFromPush = async () => {
      const hash = window.location.hash;
      const match = /^#aviso-([0-9]+)$/.exec(hash);
      if (!match && hash !== "#avisos") return;
      if (match) {
        try {
          const response = await fetch("/api/avisos/push", {
            method: "POST", signal: AbortSignal.timeout(10000),
            headers: { "Content-Type": "application/json", "X-SignaJob-Owner": owner },
            body: JSON.stringify({ action: "open", id: Number(match[1]) }),
          });
          const item = response.ok ? await response.json() : null;
          if (disposed || window.location.hash !== hash) return;
          if (item?.workOrderId) {
            router.replace("/partes/" + encodeURIComponent(item.workOrderId));
            return;
          }
        } catch {
          // Sin conexión se mantiene disponible la bandeja.
        }
      }
      if (disposed || window.location.hash !== hash) return;
      dialog.current?.showModal();
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      run();
    };
    void openFromPush();
    window.addEventListener("hashchange", openFromPush);
    const initial = window.setTimeout(run, 0);
    const interval = window.setInterval(run, 30000);
    window.addEventListener("online", run);
    document.addEventListener("visibilitychange", run);
    return () => {
      activeRequest.current?.abort();
      activeRequest.current = null;
      disposed = true;
      window.removeEventListener("hashchange", openFromPush);
      window.clearTimeout(initial);
      window.clearInterval(interval);
      window.removeEventListener("online", run);
      document.removeEventListener("visibilitychange", run);
    };
  }, [owner, router, update]);

  async function mark(id: number, through = false) {
    setSaving(true);
    try {
      const response = await fetch("/api/avisos", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-SignaJob-Owner": owner },
        body: JSON.stringify({ id, through }),
      });
      if (!response.ok || !(await response.json()).ok) throw new Error();
      setOlder(previous => previous && ({
        ...previous,
        items: previous.items.map(item => (through ? item.id <= id : item.id === id)
          ? { ...item, read: true } : item),
      }));
      await update();
    } catch {
      setError("No se pudo guardar la lectura. Vuelve a intentarlo.");
    } finally {
      setSaving(false);
    }
  }

  const page = older ?? inbox;
  const unread = inbox?.unread ?? 0;
  const first = inbox?.items[0];
  const last = page?.items.at(-1);
  const linkStyle = "tap text-sm font-semibold text-brand underline underline-offset-4 disabled:opacity-50";

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={`Avisos, ${unread} sin leer`}
        onClick={() => {
          setOlder(null);
          dialog.current?.showModal();
          scroll.current?.scrollTo(0, 0);
          void update();
        }}
        className="tap relative ml-auto inline-flex aspect-square shrink-0 items-center justify-center rounded-control text-brand hover:bg-brand-soft">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-6">
          <path d="M5 10a7 7 0 0 1 14 0c0 4 2 5 2 7H3c0-2 2-3 2-7ZM10 20a2.3 2.3 0 0 0 4 0M12 2v1" />
        </svg>
        {unread > 0 && (
          <span className="absolute top-0 right-0 min-w-5 rounded-full bg-accent-ink px-1 text-center text-xs leading-5 font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      <dialog ref={dialog} aria-labelledby="inbox-title"
        onClose={() => {
          activeRequest.current?.abort();
          activeRequest.current = null;
          setLoadingMore(false);
          setOlder(null);
          setInbox(current => current && ({ ...current, items: current.items.map(item => ({ ...item, check: undefined })) }));
        }}
        className="m-auto max-h-[88dvh] w-[min(94vw,29rem)] flex-col rounded-card bg-paper text-ink shadow-xl backdrop:bg-brand/50 open:flex">
        <div className="flex shrink-0 items-center justify-between gap-2 bg-brand px-5 py-3 text-paper">
          <div>
            <h2 id="inbox-title" className="font-display text-2xl font-semibold">Avisos</h2>
            <p aria-live="polite" className="text-sm text-accent-light">
              {inbox ? unread ? `${unread} sin leer` : "Todo al día" : "Actividad de partes"}
            </p>
          </div>
          <button type="button" className="tap px-2 text-sm font-semibold focus-visible:outline-paper"
            onClick={() => dialog.current?.close()}>Cerrar</button>
        </div>
        <div ref={scroll} data-older={older ? "yes" : undefined} className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">
          {error && <div role="alert" className="mt-3 rounded-control bg-danger/10 p-3 text-sm text-danger">
            {error} <button type="button" className={linkStyle} onClick={() => void update()}>Reintentar</button>
          </div>}
          <div className="flex flex-wrap items-center justify-between gap-x-2 py-2">
            {older ? <button type="button" className={linkStyle} onClick={() => { setOlder(null); void update(undefined, true); }}>Más recientes</button>
              : <span className="text-xs font-bold tracking-wider text-ink-soft uppercase">Actividad reciente</span>}
            {first && unread > 0 && (
              <button type="button" disabled={saving} className={linkStyle}
                onClick={() => void mark(first.id, true)}>Marcar todo como leído</button>
            )}
          </div>
          {!page && !error && <p role="status">Cargando avisos…</p>}
          {page?.items.length === 0 && (
            <p className="rounded-card bg-surface p-5 text-sm text-ink-soft">{technician ? "Aquí verás los partes que te asignen." : "Aquí verás cuándo el equipo inicia y completa los partes."}</p>
          )}
          <ul className="grid gap-3">
            {page?.items.map(item => (
              <li key={item.id} className={`rounded-card border bg-surface px-4 pt-3 pb-2 wrap-anywhere ${item.read ? "border-line" : "border-accent"}`}>
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <strong className={`text-sm ${item.completed ? "text-accent-ink" : "text-brand"}`}>
                    {item.assigned ? "Parte asignado" : item.completed ? "Trabajo completado" : "Trabajo iniciado"}
                  </strong>
                  {!item.read && <span className="rounded-full bg-accent-soft px-2 py-1 text-xs font-semibold text-accent-ink">Sin leer</span>}
                </div>
                <Link href={`/partes/${item.workOrderId}`} className="tap mt-1 flex flex-col justify-center gap-1 hover:underline"
                  onClick={() => {
                    dialog.current?.close();
                    if (!item.read) void mark(item.id);
                  }}>
                  <span className="font-display text-xl leading-tight font-semibold text-brand">{item.title}<span aria-hidden="true">&nbsp;→</span></span>
                  <span className="text-sm">{item.assigned && "Asignado por "}{item.actor}</span>
                </Link>
                {item.check && <CheckSummary check={item.check} />}
                {item.unsigned && <p className="mt-2 rounded-control bg-warn/10 px-2 py-1 text-sm font-semibold text-warn">Falta la firma del cliente</p>}
                <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
                  <div className="py-2 text-xs leading-relaxed text-ink-soft">
                    {item.queued && <p>En el móvil · {date.format(new Date(item.queued))}</p>}
                    <p>{item.queued && "Sincronizado · "}{date.format(new Date(item.confirmed))}</p>
                  </div>
                  {!item.read && <button type="button" disabled={saving} className={linkStyle}
                    onClick={() => void mark(item.id)}>Marcar leído</button>}
                </div>
              </li>
            ))}
          </ul>
          {page?.more && last && (
            <button type="button" disabled={loadingMore || saving} className={linkStyle}
              onClick={() => { setLoadingMore(true); void update(last.id); }}>
              {loadingMore ? "Cargando…" : "Ver anteriores"}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
