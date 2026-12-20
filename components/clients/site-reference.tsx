"use client";

import { useState } from "react";
import { Button, Card, controlClass } from "@/components/ui/primitives";
import { validReference, type Reference } from "@/lib/work-orders/site-check";
import { locateOnce, searchAddress, searchEndpoint, type Coordinates } from "@/lib/dashboard/location-editor";
import { LocationMap } from "./location-map";

type Saved = Reference & { validatedAt: string };
type Snapshot = {
  projectId: string | null; reference: Saved | null; proposal: (Reference & { id: string }) | null;
  pending: boolean; address: string;
};
type Props = { projectId?: string; workOrderId?: string; owner: string; office: boolean; closed?: boolean };
const provider = searchEndpoint(process.env.NEXT_PUBLIC_SITE_SEARCH_URL);

export function SiteReferenceForm({ projectId, workOrderId, owner, office, closed }: Props) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [point, setPoint] = useState<Coordinates | null>(null);
  const [radius, setRadius] = useState("100");
  const [address, setAddress] = useState("");
  const [matches, setMatches] = useState<Awaited<ReturnType<typeof searchAddress>>>([]);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [discarded, setDiscarded] = useState(false);
  const [message, setMessage] = useState("");
  const [mapKey, setMapKey] = useState(0);
  const [manual, setManual] = useState(["", ""]);
  const endpoint = workOrderId ? "/api/partes/" + workOrderId + "/referencia" : "/api/obras/" + projectId + "/referencia";
  const meters = Number(radius);
  const valid = validReference({ ...point, radiusMeters: meters });
  function move(coords: Coordinates) {
    setPoint({ latitude: coords.latitude, longitude: coords.longitude });
    setManual([coords.latitude.toFixed(6), coords.longitude.toFixed(6)]);
    setConfirmed(false);
    setMessage("");
  }
  function choose(coords: Coordinates) {
    move(coords);
    setMatches([]);
    setMapKey(k => k + 1);
  }
  async function send(action?: "validate" | "propose" | "reject") {
    if (busy) return;
    if (action && action !== "reject" && (!confirmed || !valid)) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(endpoint, {
        method: action ? "PUT" : "GET", headers: { "X-SignaJob-Owner": owner, "Content-Type": "application/json" },
        cache: "no-store", signal: AbortSignal.timeout(10000),
        body: action ? JSON.stringify({
          action, ...point, radiusMeters: meters, confirmed: true, projectId: snapshot?.projectId,
          previous: snapshot?.reference?.validatedAt ?? null, proposalId: snapshot?.proposal?.id ?? null,
        }) : undefined,
      });
      if (response.status === 409) { setSnapshot(undefined); return setMessage("La ubicación ha cambiado. Vuelve a abrirla."); }
      if (!response.ok) throw new Error();
      if (action) {
        setDiscarded(action === "reject");
        setSnapshot(undefined);
        setPoint(null);
        setManual(["", ""]);
        setMessage(action === "reject" ? "Propuesta descartada. La referencia anterior se mantiene." :
          action === "propose" ? "Punto enviado a oficina para revisión." : "Ubicación validada. Pulsa Actualizar en el mapa de Hoy.");
      } else {
        const saved: Snapshot = await response.json();
        const initial = saved.proposal ?? saved.reference;
        setSnapshot(saved);
        setAddress(saved.address);
        setMatches([]);
        setPoint(null);
        setManual(["", ""]);
        if (initial) choose(initial);
        setRadius(String(initial?.radiusMeters ?? 100));
        setConfirmed(false);
      }
    } catch {
      setMessage("No se pudo confirmar la operación. Revisa la conexión y la sesión.");
    } finally { setBusy(false); }
  }
  async function gps() {
    setBusy(true);
    setMessage("Buscando el punto…");
    try {
      const reading = await locateOnce();
      choose(reading);
      setMessage("Precisión aproximada de " + Math.ceil(reading.accuracy) + " m. Comprueba el acceso antes de confirmar.");
    } catch {
      setMessage("No se pudo leer el GPS. Puedes marcar el punto en el mapa sin dar permiso.");
    } finally { setBusy(false); }
  }
  async function search() {
    if (!provider || !address.trim()) return;
    setBusy(true);
    setMatches([]);
    setMessage("");
    try {
      const rows = await searchAddress(provider, address);
      setMatches(rows);
      if (!rows.length) setMessage("Sin resultados. Revisa la calle y el municipio.");
    } catch { setMessage("Búsqueda no disponible. Usa el mapa o el GPS."); }
    finally { setBusy(false); }
  }
  if (closed) return (
    <Card className="grid gap-2 p-panel text-sm">
      <p role="status">{message || "Quedó una propuesta de ubicación sin validar al cerrar el parte."}</p>
      {!discarded &&
        <Button type="button" disabled={busy} variant="secondary" onClick={() => void send(snapshot ? "reject" : undefined)}>
          {snapshot ? "Confirmar descarte de propuesta" : "Descartar propuesta pendiente"}
        </Button>}
    </Card>
  );
  return (
    <Card as="section" className="min-w-0 p-panel wrap-anywhere">
      <h2 id="ubicacion" className="scroll-mt-24 font-display text-xl font-bold text-brand">
        {projectId ? "Ubicación de la obra" : "Ubicación del parte suelto"}
      </h2>
      <p className="my-2 text-sm text-ink-soft">
        {projectId ? "Punto de acceso compartido por los partes de esta obra." : "Este punto solo se aplica a este parte."}
        {" "}{office ? "Validarlo no activa el seguimiento." : "Propón el acceso para que lo revise oficina. Es opcional."}
      </p>
      <p role="status" className="mb-2 text-sm font-medium text-ink-soft">{message}</p>
      {!snapshot ? <Button type="button" disabled={busy} onClick={() => void send()} variant="secondary">
        {busy ? "Consultando…" : office ? "Configurar ubicación" : "Ver o proponer ubicación"}
      </Button> : <>
        {snapshot.pending && <p className="my-3 rounded-control bg-brand-soft p-3 text-sm font-semibold text-brand">
          {office ? "Propuesta pendiente. Revisa el punto y el radio antes de validarlos." : "Ya hay una propuesta pendiente de revisión."}
        </p>}
        {(office || !snapshot.pending) && <fieldset disabled={busy} className="grid min-w-0 gap-3 text-sm">
          {snapshot.reference && <p>Referencia vigente · {snapshot.reference.radiusMeters} m de radio</p>}
          {provider ? <div className="grid min-w-0 gap-2 rounded-card bg-brand-soft p-3">
            <label>Dirección del acceso
              <input className={controlClass} maxLength={240} value={address} onChange={e => { setAddress(e.target.value); setMatches([]); }} />
            </label>
            <p>Al buscar, {provider.host} recibirá la dirección y tu IP. Omite nombres, pisos y puertas.</p>
            <Button type="button" variant="secondary" disabled={!address.trim()} onClick={search}>Enviar dirección y buscar</Button>
            {matches.map((m,i) => <button key={i} type="button" className="tap rounded-control bg-paper p-2 text-left text-brand underline"
              onClick={() => choose(m)}>{m.label}</button>)}
          </div> : snapshot.address && <p className="font-semibold">{snapshot.address}</p>}
          <div className="grid min-w-0 gap-2">
            <p>Si estás en el acceso, puedes usar el GPS una vez. Revisa o mueve el punto antes de enviarlo.
              {" "}Oficina recibirá las coordenadas del punto elegido y el radio al confirmar.</p>
            <Button type="button" variant="secondary" onClick={gps}>Usar mi ubicación actual</Button>
          </div>
          <LocationMap key={mapKey} point={point} radius={valid ? meters : 0} change={move} disabled={busy} />
          <label className="grid gap-1 font-semibold">Radio del perímetro · {radius || "—"} m
            <input type="range" min="1" max="500" value={Math.min(500, meters || 1)} className="tap w-full accent-brand"
              onChange={e => { setRadius(e.target.value); setConfirmed(false); }} />
          </label>
          <details>
            <summary className="tap cursor-pointer font-semibold text-brand">Ajuste preciso y radios mayores</summary>
            <div className="grid gap-2">
              <label>Radio en metros (1–10.000)
                <input className={controlClass} type="number" min="1" max="10000" value={radius}
                  onChange={e => { setRadius(e.target.value); setConfirmed(false); }} />
              </label>
              {["Latitud", "Longitud"].map((label,i) => <label key={label}>{label}
                <input className={controlClass} inputMode="decimal" value={manual[i]} onChange={e => {
                  setManual(manual.map((v,j) => i === j ? e.target.value : v));
                  setConfirmed(false);
                  setPoint(null);
                }} />
              </label>)}
              <Button type="button" variant="secondary" onClick={() => {
                const [latitude, longitude] = manual.map(v => Number(v.replace(",", ".")));
                if (manual.every(v => v.trim()) && validReference({ latitude, longitude, radiusMeters: meters })) choose({ latitude, longitude });
                else setMessage("Revisa las dos coordenadas y el radio.");
              }}>Situar coordenadas</Button>
            </div>
          </details>
          <label className="tap flex items-center gap-3">
            <input type="checkbox" disabled={!valid} checked={confirmed} className="size-5 shrink-0 accent-brand"
              onChange={e => setConfirmed(e.target.checked)} />
            Confirmo que este punto y radio corresponden al acceso del trabajo.
          </label>
          <Button type="button" disabled={!valid || !confirmed || busy} onClick={() => void send(office ? "validate" : "propose")}>
            {office ? "Validar ubicación" : "Enviar propuesta a oficina"}
          </Button>
          {snapshot.proposal && <details>
            <summary className="tap cursor-pointer text-danger">Descartar propuesta</summary>
            <Button type="button" variant="danger" onClick={() => void send("reject")}>Confirmar descarte</Button>
          </details>}
        </fieldset>}
        <button type="button" className="tap mt-2 text-sm text-brand underline" disabled={busy}
          onClick={() => { setSnapshot(undefined); setMessage(""); }}>Cerrar sin guardar</button>
      </>}
    </Card>
  );
}
