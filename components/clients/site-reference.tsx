"use client";

import { useState } from "react";
import { Button, Card } from "@/components/ui/primitives";
import { validReference, type Reference } from "@/lib/work-orders/site-check";

const input = "mt-1 block w-full min-w-0 rounded-control border border-control bg-paper px-3 py-2 text-base";
type Saved = Reference & { validatedAt: string };

export function SiteReferenceForm({ projectId, owner }: { projectId: string; owner: string }) {
  const [reference, setReference] = useState<Saved | null>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const endpoint = "/api/obras/" + projectId + "/referencia";

  async function send(form?: HTMLFormElement) {
    const values = form && new FormData(form);
    const data = values && {
      latitude: Number(values.get("latitude")), longitude: Number(values.get("longitude")),
      radiusMeters: Number(values.get("radiusMeters")), confirmed: values.has("confirmed"),
      previous: reference?.validatedAt ?? null,
    };
    if (data && !validReference(data)) return setMessage("Comprueba las coordenadas y el radio.");
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(endpoint, {
        method: data ? "PUT" : "GET", headers: { "X-SignaJob-Owner": owner, "Content-Type": "application/json" },
        cache: "no-store", signal: AbortSignal.timeout(10000), body: JSON.stringify(data),
      });
      if (response.status === 409) return setMessage("La referencia ha cambiado. Recarga la ficha.");
      if (!response.ok) throw new Error();
      const saved = await response.json();
      if (data) {
        setReference({ ...data, validatedAt: saved.validatedAt });
        setMessage("Referencia validada. Se aplicará a las próximas comprobaciones.");
      } else setReference(saved.reference);
    } catch {
      setMessage("No se pudo confirmar la operación. Revisa la conexión y la sesión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="section" className="min-w-0 p-panel">
      <h2 className="font-display text-xl font-bold text-brand">Perímetro de la obra</h2>
      <p className="my-3 text-sm text-ink-soft">
        Usa el punto fijo de acceso a la obra. Guardarlo no activa la verificación del equipo.
      </p>
      {reference === undefined ? (
        <Button type="button" disabled={busy} variant="secondary" onClick={() => void send()}>
          {busy ? "Consultando…" : "Configurar referencia"}
        </Button>
      ) : (
        <form key={reference?.validatedAt ?? "new"} onSubmit={event => {
          event.preventDefault();
          void send(event.currentTarget);
        }}>
          <fieldset disabled={busy} className="grid min-w-0 gap-3 text-sm font-medium">
            <label>Latitud<input required type="number" step="any" min="-90" max="90" name="latitude"
              className={input} defaultValue={reference?.latitude} /></label>
            <label>Longitud<input required type="number" step="any" min="-180" max="180" name="longitude"
              className={input} defaultValue={reference?.longitude} /></label>
            <label>Radio en metros<input required type="number" min="1" max="10000" name="radiusMeters"
              className={input} defaultValue={reference?.radiusMeters} /></label>
            <label className="tap flex items-center gap-3">
              <input required type="checkbox" name="confirmed" className="size-5 shrink-0 accent-brand" />
              He comprobado el punto y el radio de esta obra.
            </label>
            <Button type="submit">{busy ? "Guardando…" : "Validar referencia"}</Button>
          </fieldset>
        </form>
      )}
      <p role="status" className="mt-2 text-sm text-ink-soft empty:hidden">{message}</p>
    </Card>
  );
}
