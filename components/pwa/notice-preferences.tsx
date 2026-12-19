"use client";

import { useEffect, useState } from "react";
import { noticeMessage, noticeRequest } from "@/lib/notice-request";
import { Button, Card } from "@/components/ui/primitives";
import { defaults, type NoticeEvent, type Preferences } from "@/lib/work-orders/notice-preferences";

const labels = {
  IN_PROGRESS: "Parte iniciado",
  COMPLETED: "Parte cerrado",
  ASSIGNED: "Me asignan un parte",
};
const endpoint = "/api/avisos/preferencias";
const inputClass = "tap w-full min-w-0 rounded-control border border-control bg-paper px-2 text-base text-ink";

export function NoticePreferences({ owner, technician }: { owner: string; technician: boolean }) {
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [retry, setRetry] = useState(0);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const rows: NoticeEvent[] = technician ? ["ASSIGNED"] : ["IN_PROGRESS", "COMPLETED"];

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), 20000);
    let disposed = false;
    async function load() {
      try {
        const response = await noticeRequest(endpoint, {
          headers: { "X-SignaJob-Owner": owner }, signal: controller.signal,
        }, true);
        const { preferences } = await response.json();
        if (!disposed) setPrefs(preferences ?? defaults(Intl.DateTimeFormat().resolvedOptions().timeZone));
      } catch (error) {
        if (!disposed) setMessage(noticeMessage(error, "No se pudieron leer tus preferencias. Recarga la aplicación."));
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      disposed = true;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [owner, retry]);

  function edit(next: Preferences) {
    setPrefs(next);
    setDirty(true);
    setMessage("");
  }

  async function save() {
    setSaving(true);
    setMessage("");
    try {
      await noticeRequest(endpoint, {
        method: "PUT", headers: { "Content-Type": "application/json", "X-SignaJob-Owner": owner },
        body: JSON.stringify(prefs), signal: AbortSignal.timeout(12000),
      });
      setDirty(false);
      setMessage("Preferencias guardadas para los próximos avisos.");
    } catch (error) {
      setMessage(noticeMessage(error, "No se pudieron guardar los cambios. Vuelve a intentarlo."));
    } finally {
      setSaving(false);
    }
  }

  const quiet = prefs?.quiet;
  const invalid = quiet?.enabled && (!quiet.start || !quiet.end || quiet.start === quiet.end);
  return (
    <Card as="section" className="flex flex-col gap-3 p-4">
      <h3 className="font-semibold text-ink">Mis notificaciones</h3>
      {!prefs || !quiet ? (
        <div role="status" className="text-sm text-ink-soft">
          {message || "Cargando tus preferencias…"}
          {message && <Button className="mt-2 w-full" variant="secondary" onClick={() => {
            setMessage("");
            setRetry(retry + 1);
          }}>Reintentar</Button>}
        </div>
      ) : (
        <fieldset disabled={saving} className="flex min-w-0 flex-col gap-3">
          <legend className="sr-only">Canales y horario de aviso</legend>
          <p className="text-sm text-ink-soft">Elige dónde recibir cada aviso. Se aplica a todos tus dispositivos.</p>
          <table className="w-full text-sm text-ink">
            <thead className="bg-brand-soft text-brand">
              <tr><th className="rounded-l-control px-2 py-2 text-left">Evento</th>
                <th className="px-1">Campana</th><th className="rounded-r-control px-1">Móvil</th></tr>
            </thead>
            <tbody>{rows.map(event => (
              <tr key={event} className="border-b border-line">
                <th scope="row" className="py-2 pr-1 text-left font-medium">{labels[event]}</th>
                {(["bell", "push"] as const).map(channel => (
                  <td key={channel}>
                    <label className="tap flex cursor-pointer items-center justify-center">
                      <input type="checkbox" className="size-5 accent-brand"
                        aria-label={labels[event] + (channel === "bell" ? " en la campana" : " en el móvil")}
                        checked={prefs[event][channel]}
                        onChange={e => edit({ ...prefs, [event]: { ...prefs[event], [channel]: e.target.checked } })} />
                    </label>
                  </td>
                ))}
              </tr>
            ))}</tbody>
          </table>
          {!technician && <div className="border-b border-line pb-3">
            <label className="tap flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold">
              Resumen diario de mi agenda comercial
              <input type="checkbox" className="size-5 shrink-0 accent-brand" checked={prefs.agendaPush}
                onChange={e => edit({ ...prefs, agendaPush: e.target.checked })} />
            </label>
            <p className="text-sm text-ink-soft">Aviso por la mañana si tienes seguimientos para hoy, atrasados o presupuestos para revisar. Activa los avisos en este dispositivo. Durante el horario de silencio se omite el resumen.</p>
          </div>}
          {rows.some(event => prefs[event].push && !prefs[event].bell) && (
            <p className="text-sm text-ink-soft">Si eliges solo móvil, activa los avisos en cada dispositivo. Esos avisos no aparecerán en la campana.</p>
          )}
          <label className="tap flex cursor-pointer items-center justify-between gap-2 text-sm font-semibold text-ink">
            Silenciar el móvil por horario
            <input type="checkbox" className="size-5 shrink-0 accent-brand" checked={quiet.enabled}
              onChange={e => edit({ ...prefs, quiet: { ...quiet, enabled: e.target.checked } })} />
          </label>
          {quiet.enabled && (
            <div className="flex flex-col gap-3 rounded-control bg-brand-soft p-3 text-sm text-ink">
              <div className="grid grid-cols-2 gap-2">
                {(["start", "end"] as const).map(field => (
                  <label key={field} className="flex min-w-0 flex-col gap-1">
                    {field === "start" ? "Desde" : "Hasta"}
                    <input type="time" value={quiet[field]} className={inputClass}
                      onChange={e => edit({ ...prefs, quiet: { ...quiet, [field]: e.target.value } })} />
                  </label>
                ))}
              </div>
              <label className="flex min-w-0 flex-col gap-1">
                Zona horaria
                <select className={inputClass} value={quiet.zone}
                  onChange={e => edit({ ...prefs, quiet: { ...quiet, zone: e.target.value } })}>
                  {Array.from(new Set([quiet.zone, Intl.DateTimeFormat().resolvedOptions().timeZone,
                    "Europe/Madrid", "Atlantic/Canary"])).map(zone => (
                    <option key={zone} value={zone}>{zone === "Atlantic/Canary" ? "Canarias" :
                      zone === "Europe/Madrid" ? "Península y Baleares" : zone}</option>
                  ))}
                </select>
              </label>
              <p>Durante esta franja diaria solo se guardan los avisos que tengas marcados en la campana.</p>
              {invalid && <p role="alert" className="font-semibold text-danger">Elige dos horas distintas.</p>}
            </div>
          )}
          <Button type="button" disabled={!dirty || invalid || saving} onClick={save}>
            {saving ? "Guardando…" : "Guardar preferencias"}
          </Button>
          <p className="empty:hidden text-sm text-ink-soft" role="status">{message}</p>
        </fieldset>
      )}
    </Card>
  );
}
