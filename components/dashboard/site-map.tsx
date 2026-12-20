"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, Card } from "@/components/ui/primitives";
import { CheckSummary } from "@/components/work-orders/check-summary";
import type { ActiveSite } from "@/lib/dashboard/site-map";
import { clamp, fit, pixel, project, scaleBar, visibleTiles, world, wrap, type View } from "@/lib/dashboard/map-geometry";

const height = 312;
const tool = "tap inline-flex min-w-11 items-center justify-center rounded-control border border-line bg-surface px-2 font-semibold text-brand shadow-sm disabled:opacity-50";

function MapView({ sites, selected, select }: {
  sites: ActiveSite[]; selected: string; select: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; view: View } | null>(null);
  const [width, setWidth] = useState(0);
  const [manual, setManual] = useState<View | null>(null);
  const [streets, setStreets] = useState(false);
  const [failed, setFailed] = useState(false);
  const points = sites.flatMap((site, index) => site.point ? [{ ...project(site.point), site, index }] : []);
  const view = manual ?? fit(points, width, height);
  const bar = scaleBar(view);
  const focus = points.find(p => p.site.id === selected);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(entries => setWidth(entries[0].contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function pan(origin: View, dx: number, dy: number) {
    setManual({ zoom: origin.zoom, x: wrap(origin.x + dx / world(origin.zoom)),
      y: clamp(origin.y + dy / world(origin.zoom)) });
  }

  return (
    <div className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center gap-1.5 text-sm">
        <button type="button" className={tool} aria-label="Alejar" disabled={view.zoom === 0}
          onClick={() => setManual({ ...view, zoom: view.zoom - 1 })}>−</button>
        <button type="button" className={tool} aria-label="Acercar" disabled={view.zoom >= 19}
          onClick={() => setManual({ ...view, zoom: view.zoom + 1 })}>+</button>
        <button type="button" className={tool} onClick={() => setManual(null)}>Ver todas</button>
        {focus && <button type="button" className={tool} onClick={() => setManual({
          x: focus.x, y: focus.y, zoom: Math.max(view.zoom, 16),
        })}>Centrar {focus.index + 1}</button>}
      </div>
      <div ref={box} role="group" tabIndex={0} aria-label="Mapa de obras. Arrastra o usa las flechas para desplazarlo."
        className="relative isolate touch-none overflow-hidden rounded-card border border-brand/15 bg-[#e6efee] text-brand"
        style={{ height, backgroundImage: "linear-gradient(#12496016 1px, transparent 1px),linear-gradient(90deg,#12496016 1px, transparent 1px)",
          backgroundSize: "40px 40px", backgroundPosition: (width / 2 - view.x * world(view.zoom)) + "px " + (height / 2 - view.y * world(view.zoom)) + "px" }}
        onKeyDown={event => {
          const delta: Record<string, number[]> = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] };
          const move = delta[event.key];
          if (move) { event.preventDefault(); pan(view, move[0], move[1]); }
        }}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("a,button")) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, view };
        }}
        onPointerMove={event => {
          const from = drag.current;
          if (from && event.isPrimary) pan(from.view, from.x - event.clientX, from.y - event.clientY);
        }}
        onLostPointerCapture={() => { drag.current = null; }}>
        {streets && width > 0 && (
          <svg width="100%" height={height} aria-hidden="true" className="pointer-events-none absolute inset-0">
            {visibleTiles(view, width, height).map(tile => (
              <image key={tile.key} href={"https://tile.openstreetmap.org/" + tile.path}
                x={tile.x} y={tile.y} width="256" height="256"
                onError={() => { setStreets(false); setFailed(true); }} />
            ))}
          </svg>
        )}
        <span aria-hidden="true" className="pointer-events-none absolute left-2 top-2 rounded-md bg-white/95 px-2 py-1 text-xs font-bold">↑ N</span>
        {focus && (
          <span className="pointer-events-none absolute left-12 right-2 top-2 w-fit max-w-[calc(100%-4rem)] truncate rounded-md bg-white/95 px-2 py-1 text-xs font-semibold shadow-sm">
            {focus.index + 1} · {focus.site.name}
          </span>
        )}
        {!streets && <span className="pointer-events-none absolute bottom-2 right-3 text-xs font-semibold tracking-wider">VISTA LOCAL</span>}
        {width > 0 && points.map(point => {
          const pos = pixel(point, view, width, height);
          if (pos.x < 0 || pos.x > width || pos.y < 0 || pos.y > height) return null;
          const active = point.site.id === selected;
          return (
            <button type="button" key={point.site.id} title={point.site.name}
              aria-pressed={active} aria-label={"Obra " + (point.index + 1) + ", " + point.site.name}
              onClick={() => select(point.site.id)}
              style={{ left: pos.x, top: pos.y }}
              className={"absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:z-20 " + (active ? "z-10" : "")}>
              <span className={"grid size-8 place-items-center rounded-full border-2 border-white text-sm font-bold text-white shadow-md " +
                (point.site.inProgress ? "bg-accent-ink " : "bg-brand ") + (active ? "ring-4 ring-brand/30" : "")}>
                {point.index + 1}
              </span>
            </button>
          );
        })}
        <span className="pointer-events-none absolute bottom-1 left-2 rounded bg-white/95 px-2 py-1 text-center text-xs">
          {bar.label}<span className="block h-1 border-x border-b border-brand" style={{ width: bar.width }} />
        </span>
        {streets && <a className="absolute bottom-0 right-0 z-20 bg-white px-1 text-xs underline"
          href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
        <span><span className="text-accent-ink">●</span> Parte en curso</span>
        <span><span className="text-brand">●</span> Sin parte en curso</span>
      </div>
      <p id="osm-privacy" className="mt-3 text-xs leading-relaxed text-ink-soft">
        Al mostrar calles, OpenStreetMap recibe tu dirección IP y la zona consultada.
      </p>
      <button type="button" aria-describedby="osm-privacy" className="tap text-sm font-semibold text-brand underline underline-offset-4"
        onClick={() => { setFailed(false); setStreets(!streets); }}>
        {streets ? "Volver al mapa local" : "Mostrar calles con OpenStreetMap"}
      </button>
      {failed && <p role="status" className="text-sm text-ink-soft">No se cargaron las calles. Se mantiene la vista local.</p>}
    </div>
  );
}

function Explorer({ sites }: { sites: ActiveSite[] }) {
  const [id, select] = useState("");
  const [filter, setFilter] = useState("");
  const filtered = sites.filter(site => (site.name + " " + (site.address ?? "")).toLowerCase().includes(filter.trim().toLowerCase()));
  const selected = filtered.find(site => site.id === id) ?? filtered.find(site => site.point) ?? filtered[0];
  const located = filtered.filter(site => site.point).length;
  if (!sites.length) return <p role="status">No hay obras activas ni partes sueltos pendientes o en curso.</p>;
  return (
    <>
      <label className="block text-sm font-semibold text-ink">Buscar obra, parte o dirección
        <input type="search" className="tap mt-1 block w-full min-w-0 rounded-control border border-control bg-paper px-3 text-base font-normal"
          value={filter} onChange={event => setFilter(event.target.value)} />
      </label>
      <p role="status" className="text-sm text-ink-soft">{filtered.length} en la lista · {located} en el mapa · {filtered.length - located} sin referencia</p>
      {selected && (
        <div className="grid min-w-0 gap-4 @3xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          {located ? <MapView key={filter} sites={filtered} selected={selected.id} select={select} /> : (
            <p className="rounded-card bg-brand-soft p-4 text-sm">Elige una obra o un parte y pulsa «Configurar ubicación» para situarlo en el mapa.</p>
          )}
          <div className="min-w-0">
            <section aria-live="polite" className="rounded-card border border-line bg-paper p-3 wrap-anywhere">
              <h3 className="font-display text-xl font-bold text-brand">{filtered.indexOf(selected) + 1} · {selected.name}</h3>
              <p className="text-sm font-semibold text-accent-ink">{selected.orderId ? "Parte suelto" : "Obra"}</p>
              <p className="text-sm text-ink-soft">{selected.address || "Sin dirección"}</p>
              <p className="mt-2 text-sm font-semibold">Partes en curso · {selected.inProgress}</p>
              {selected.check && <CheckSummary key={selected.id} check={selected.check} workOrderId={selected.check.workOrderId} />}
              <Link href={(selected.orderId ? "/partes/" + selected.orderId : "/clientes/" + selected.clientId + "/obras/" + selected.id) + "#ubicacion"} prefetch={false}
                className="tap inline-flex items-center text-sm font-semibold text-brand underline underline-offset-4">{selected.pending ? "Revisar propuesta" : selected.point ? "Ver ubicación" : "Configurar ubicación"} →</Link>
            </section>
            <ol className="mt-3 max-h-60 divide-y divide-line overflow-y-auto">
              {filtered.map((site, index) => (
                <li key={site.id}>
                  <button type="button" aria-pressed={selected.id === site.id}
                    className="tap flex w-full items-center gap-3 rounded-control px-2 py-2 text-left text-sm aria-pressed:bg-brand-soft"
                    onClick={() => select(site.id)}>
                    <span className={"grid size-7 shrink-0 place-items-center rounded-full font-semibold text-white " +
                      (!site.point ? "bg-ink-soft" : site.inProgress ? "bg-accent-ink" : "bg-brand")}>{index + 1}</span>
                    <span className="min-w-0 wrap-anywhere"><strong>{site.name}</strong>
                      <span className="block text-xs text-ink-soft">{site.orderId ? "Parte · " : "Obra · "}{site.pending ? "Por revisar" : site.point ? "Con ubicación" : "Sin referencia"}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </>
  );
}

export function SiteMap({ owner }: { owner: string }) {
  const [sites, setSites] = useState<ActiveSite[] | null>(null);
  const [status, setStatus] = useState<"closed" | "loading" | "ready" | "error">("closed");
  const request = useRef<AbortController | null>(null);
  function close() {
    request.current?.abort();
    setSites(null);
    setStatus("closed");
  }
  useEffect(() => {
    function hide() { if (document.hidden) close(); }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", close);
    return () => {
      request.current?.abort();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", close);
    };
  }, []);
  async function load() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setStatus("loading");
    setSites(null);
    const timeout = window.setTimeout(() => controller.abort("timeout"), 12000);
    try {
      const response = await fetch("/api/obras/mapa", {
        headers: { "X-SignaJob-Owner": owner }, cache: "no-store", signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (controller.signal.aborted) return;
      setSites(data.sites);
      setStatus("ready");
    } catch {
      if (!controller.signal.aborted || controller.signal.reason === "timeout") setStatus("error");
    } finally {
      clearTimeout(timeout);
    }
  }
  return (
    <Card as="section" className="@container flex min-w-0 flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-brand">Mapa de obras y partes sueltos</h2>
        <div className="flex flex-wrap gap-2">
          {status === "ready" && <button type="button" onClick={load} className="tap text-sm font-semibold text-brand">Actualizar</button>}
          <Button type="button" size="sm" variant="secondary" onClick={status === "closed" ? load : close}>
            {status === "closed" ? "Abrir mapa" : "Cerrar mapa"}
          </Button>
        </div>
      </div>
      {status === "loading" && <p role="status">Cargando obras…</p>}
      {status === "error" && <div role="alert">No se pudo consultar el mapa. Revisa la conexión y la sesión.
        <Button type="button" variant="ghost" onClick={load}>Reintentar</Button></div>}
      {sites && <>
        <p className="text-sm text-ink-soft">Cada punto es un lugar de trabajo validado. La última comprobación no indica quién está allí ahora.</p>
        <Explorer sites={sites} />
      </>}
    </Card>
  );
}
