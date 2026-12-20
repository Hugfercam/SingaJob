"use client";

import { useEffect, useRef, useState } from "react";
import { project, visibleTiles, type View } from "@/lib/dashboard/map-geometry";
import { offset, radiusPixels, type Coordinates } from "@/lib/dashboard/location-editor";

const height = 264;
const tool = "tap min-w-11 rounded-control border border-line bg-paper px-3 font-semibold text-brand disabled:opacity-50";

export function LocationMap({ point, radius, change, disabled }: {
  point: Coordinates | null; radius: number; change: (point: Coordinates) => void; disabled: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ view: View; x: number; y: number; pin: boolean } | null>(null);
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(point ? 17 : 5);
  const [streets, setStreets] = useState(false);
  const [failed, setFailed] = useState(false);
  const [displacement, setDisplacement] = useState({ x: 0, y: 0 });
  const view = { ...project(point ?? { latitude: 40, longitude: -4 }), zoom };
  const diameter = 2 * radiusPixels(radius, view);
  useEffect(() => {
    const observer = new ResizeObserver(entries => setWidth(entries[0].contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="grid min-w-0 gap-2 text-sm">
      {!point && !streets && <p className="rounded-control bg-brand-soft p-3 font-medium text-brand">
        ¿Prefieres marcar el acceso sin GPS? Muestra las calles, acerca el mapa y toca el lugar.
      </p>}
      <div className={point || streets ? "flex flex-wrap items-center gap-2" : "hidden"}>
        <button className={tool} type="button" disabled={disabled || zoom <= 1} aria-label="Alejar" onClick={() => setZoom(zoom - 1)}>−</button>
        <button className={tool} type="button" disabled={disabled || zoom >= 19} aria-label="Acercar" onClick={() => setZoom(zoom + 1)}>+</button>
        <span>{point ? "Arrastra el punto o toca el mapa" : "Toca para situar el acceso"}</span>
      </div>
      <div ref={box} hidden={!point && !streets} role="group" aria-label="Ubicación del acceso. Usa las flechas para ajustar el punto." tabIndex={disabled ? -1 : 0}
        className="relative isolate touch-none overflow-hidden rounded-card bg-[#e6efee] text-brand select-none"
        style={{ height, backgroundImage: "linear-gradient(#12496016 1px, transparent 1px),linear-gradient(90deg,#12496016 1px, transparent 1px)", backgroundSize: "32px 32px" }}
        onKeyDown={e => {
          if (disabled) return;
          const dirs: Record<string, number[]> = { ArrowLeft: [-8,0], ArrowRight: [8,0], ArrowUp: [0,-8], ArrowDown: [0,8] };
          const d = dirs[e.key];
          if (d) { e.preventDefault(); change(offset(view, d[0], d[1])); }
        }}
        onPointerDown={e => {
          if (disabled || !e.isPrimary || e.button !== 0 || (e.target as Element).closest("a")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { view, x: e.clientX, y: e.clientY, pin: !!(e.target as Element).closest("[data-pin]") };
        }}
        onPointerMove={e => {
          const d = drag.current;
          if (!d || disabled || !e.isPrimary) return;
          if (d.pin) {
            setDisplacement({ x: e.clientX - d.x, y: e.clientY - d.y });
            return;
          }
          if (Math.hypot(d.x - e.clientX, d.y - e.clientY) > 3) change(offset(d.view, d.x - e.clientX, d.y - e.clientY));
        }}
        onPointerCancel={() => { drag.current = null; setDisplacement({ x: 0, y: 0 }); }}
        onPointerUp={e => {
          const d = drag.current;
          if (!e.isPrimary || !d || disabled) return;
          drag.current = null;
          setDisplacement({ x: 0, y: 0 });
          const rect = e.currentTarget.getBoundingClientRect();
          if (d.pin) change(offset(d.view, e.clientX - d.x, e.clientY - d.y));
          else if (Math.hypot(d.x - e.clientX, d.y - e.clientY) <= 3)
            change(offset(d.view, e.clientX - rect.left - width / 2, e.clientY - rect.top - height / 2));
        }}>
        {streets && width > 0 && visibleTiles(view, width, height).map(tile => (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" draggable={false} key={tile.key} src={"https://tile.openstreetmap.org/" + tile.path}
            onError={() => { setFailed(true); setStreets(false); }}
            className="pointer-events-none absolute max-w-none" width={256} height={256} style={{ left: tile.x, top: tile.y }} />
        ))}
        {point && <>
          <span className="pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 rounded-full border-2 border-brand bg-brand/15"
            style={{ width: diameter, height: diameter }} />
          <span data-pin style={{ transform: "translate(" + displacement.x + "px," + displacement.y + "px)" }}
            className="absolute top-1/2 left-1/2 grid size-11 -translate-1/2 cursor-grab place-items-center">
            <span className="size-6 rounded-full border-4 border-white bg-brand shadow-md" />
          </span>
          <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-paper px-2 py-1 font-semibold">Radio · {radius} m</span>
        </>}
        {streets && <a className="absolute right-0 bottom-0 bg-white px-1 text-xs underline" target="_blank" rel="noopener"
          href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>}
      </div>
      {point && diameter > height && <p>Aléjate con − para ver todo el perímetro.</p>}
      <p className="text-ink-soft">Al mostrar calles, OpenStreetMap recibe tu IP y la zona consultada.</p>
      <button type="button" disabled={disabled} className={tool} onClick={() => { setFailed(false); setStreets(!streets); }}>
        {streets ? "Ocultar calles" : "Mostrar calles con OpenStreetMap"}
      </button>
      {failed && <p role="alert">No se cargaron las calles. Puedes reintentar o usar el ajuste preciso.</p>}
    </div>
  );
}
