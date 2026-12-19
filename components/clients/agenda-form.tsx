"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, controlClass } from "@/components/ui/primitives";
import { scheduleFollowUp } from "@/lib/clients/schedule";

export function AgendaForm({ clients, owners, initial, day, daily }: {
  clients: { id: string; name: string; date: string; kind: string; ownerId: string; updatedAt: string }[];
  owners: { id: string; name: string; role: string }[];
  initial: string;
  day: string;
  daily: boolean;
}) {
  const router = useRouter();
  const [id, setId] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const client = clients.find(c => c.id === id);
  return (
    <details id="programar" open={!!initial} className="scroll-mt-32 rounded-card border border-line bg-surface px-4 shadow-card">
      <summary className="tap cursor-pointer py-3 font-semibold text-brand">{initial ? "Reprogramar seguimiento" : "+ Programar seguimiento"}</summary>
      <form className="pb-4" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setError("");
        start(async () => {
          try {
            const result = await scheduleFollowUp(data);
            if (result.error) return setError(result.error);
            setId("");
            router.replace("/clientes/comercial/agenda?fecha=" + data.get("date") + (daily ? "&vista=dia" : "") + "&guardado=1");
          } catch {
            setError("No se pudo confirmar el cambio. Recarga la agenda y comprueba la fecha.");
          }
        });
      }}>
        <fieldset disabled={pending} className="grid min-w-0 gap-3 text-sm @xl:grid-cols-2">
          <label className="min-w-0">Cliente
            <select className={controlClass} name="clientId" required value={id}
              onChange={event => { setId(event.target.value); setError(""); }}>
              <option value="">Elige un cliente</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <input type="hidden" name="updatedAt" value={client?.updatedAt ?? ""} />
          <label key={"date" + id} className="min-w-0">Fecha
            <input type="date" name="date" required min="1001-01-01" max="9998-12-31" className={controlClass}
              defaultValue={client?.date || day} />
          </label>
          <label key={"kind" + id} className="min-w-0">Tipo
            <select name="kind" className={controlClass} defaultValue={client?.kind ?? ""}>
              <option value="">Seguimiento general</option>
              <option value="CALL">Llamada</option>
              <option value="VISIT">Visita</option>
            </select>
          </label>
          <label key={"owner" + id} className="min-w-0">Responsable del cliente
            <select name="ownerId" className={controlClass} defaultValue={client?.ownerId ?? ""}>
              <option value="">Sin responsable</option>
              {client?.ownerId && !owners.some(o => o.id === client.ownerId) &&
                <option value={client.ownerId}>Responsable inactivo · elige otro</option>}
              {owners.map(o => <option key={o.id} value={o.id}>{o.name}{o.role === "TECHNICIAN" ? " · sin aviso comercial" : ""}</option>)}
            </select>
          </label>
          <p className="text-ink-soft @xl:col-span-2">{client?.date
            ? "Se sustituirá la cita del " + client.date.split("-").reverse().join("/") + "."
            : "Cada cliente tiene un próximo seguimiento."} El responsable también se actualizará en la ficha.</p>
          {error && <p role="alert" className="text-danger @xl:col-span-2">{error}</p>}
          <Button type="submit" disabled={!client || pending}>{pending ? "Guardando…" : "Guardar seguimiento"}</Button>
        </fieldset>
      </form>
    </details>
  );
}
