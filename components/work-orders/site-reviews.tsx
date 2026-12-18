"use client";

import { useEffect, useState } from "react";
import { Button, Card } from "@/components/ui/primitives";
import { outcomes, reasons, resolutions, type CheckRow } from "@/lib/work-orders/site-check";

export function SiteReviews({ workOrderId, owner, office }: {
  workOrderId: string; owner: string; office: boolean;
}) {
  const [rows, setRows] = useState<CheckRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const url = "/api/partes/" + workOrderId + "/verificacion";
  const choices = office ? resolutions : reasons;

  useEffect(() => {
    if (!rows?.length) return;
    function refresh() {
      clearTimeout(timer);
      const now = Date.now();
      setRows(current => {
        if (!current) return current;
        return current.filter(row => Date.parse(row.expiresAt) > now);
      });
    }
    const next = Math.min(...rows.map(row => Date.parse(row.expiresAt)));
    const timer = setTimeout(refresh, Math.min(86400000, Math.max(0, next - Date.now())));
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [rows]);

  async function load(id?: string, choice?: FormDataEntryValue | null) {
    setBusy(true);
    setMessage("");
    const headers = { "X-SignaJob-Owner": owner, "Content-Type": "application/json" };
    try {
      if (id) {
        const saved = await fetch(url, {
          method: "POST", headers, signal: AbortSignal.timeout(10000),
          body: JSON.stringify({ id, [office ? "resolution" : "reason"]: choice }),
        });
        if (!saved.ok) throw new Error();
      }
      const response = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      setRows((await response.json()).checks);
      if (id) setMessage(office ? "Revisión guardada." : "Revisión solicitada.");
    } catch {
      setRows(null);
      setMessage("No se pudo confirmar la operación. Vuelve a consultar los resultados.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="section" className="flex min-w-0 flex-col gap-3 p-4">
      <h2 className="font-display text-xl font-bold text-brand">Comprobación en obra</h2>
      <p className="text-sm text-ink-soft">Es una estimación puntual del móvil. Por sí sola no acredita la presencia o ausencia de una persona.</p>
      {rows?.length === 0 && <p className="text-sm">No hay comprobaciones disponibles.</p>}
      {rows?.map(row => (
        <div key={row.id} className="flex min-w-0 flex-col gap-2 rounded-control bg-brand-soft p-3 text-sm">
          <p>{row.moment === "START" ? "Inicio" : "Cierre"} · {new Date(row.occurredAt).toLocaleString("es-ES")}</p>
          <strong>{row.resolution === "DISREGARD" ? "Lectura descartada" : outcomes[row.result]}</strong>
          {row.reason && <p>{row.resolution ? "Revisión realizada" : "Revisión pendiente"} · {reasons[row.reason]}</p>}
          {row.resolution === "CONFIRM" && <p>La oficina ha mantenido la lectura.</p>}
          {!row.resolution && (office ? !!row.reason : !row.reason) && (
            <form className="flex min-w-0 flex-col gap-2" onSubmit={event => {
              event.preventDefault();
              void load(row.id, new FormData(event.currentTarget).get("choice"));
            }}>
              <label>{office ? "Decisión tras revisar la incidencia" : "Motivo de la revisión"}
                <select required disabled={busy} name="choice" defaultValue=""
                  className="tap mt-1 block w-full min-w-0 rounded-control border border-control bg-paper px-2">
                  <option value="" disabled>Elige una opción</option>
                  {Object.entries(choices).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
                </select>
              </label>
              <Button type="submit" disabled={busy}>{office ? "Guardar decisión" : "Solicitar revisión"}</Button>
            </form>
          )}
        </div>
      ))}
      <Button type="button" variant="secondary" disabled={busy} onClick={() => rows ? setRows(null) : void load()}>
        {busy ? "Un momento…" : rows ? "Ocultar resultados" : "Consultar resultados"}
      </Button>
      <p role="status" className="text-sm empty:hidden">{message}</p>
    </Card>
  );
}
