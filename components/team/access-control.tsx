"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, Card, controlClass, SectionTitle } from "@/components/ui/primitives";
import { roleLabel } from "@/lib/domain/roles";
import { changeAccess, type listTeamAccess } from "@/lib/team/access";

type Member = Awaited<ReturnType<typeof listTeamAccess>>[number];

export function AccessControl({ members }: { members: Member[] }) {
  const [id, setId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const selected = members.find(m => m.id === id);
  const suspended = members.filter(m => !m.active).length;
  if (!members.length) return null;
  return (
    <Card as="section" className="grid min-w-0 gap-3 p-panel">
      <SectionTitle>Acceso del equipo</SectionTitle>
      <p className="text-sm text-ink-soft">Solo administración · {suspended} cuentas suspendidas</p>
      <label className="grid min-w-0 gap-1 text-sm font-medium">Persona
        <select className={controlClass} value={id} disabled={pending} onChange={e => {
          setId(e.target.value); setError(""); setMessage("");
        }}>
          <option value="">Selecciona una cuenta</option>
          {members.map(m => <option key={m.id} value={m.id}>
            {m.name} · {m.email}{!m.active && " · Suspendida"}
          </option>)}
        </select>
      </label>
      {selected && <form key={selected.id + ":" + selected.accessVersion} onSubmit={event => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        data.set("id", selected.id);
        data.set("version", String(selected.accessVersion));
        setError(""); setMessage("");
        start(async () => {
          try {
            const result = await changeAccess(data);
            if (result.error) setError(result.error);
            else { setMessage(selected.name + " · " + result.message); setId(""); }
          } catch { setError("Revisa la conexión y comprueba el estado antes de reintentar."); }
        });
      }}>
        <fieldset className="grid min-w-0 gap-3 text-sm wrap-anywhere" disabled={pending}>
          <legend className="mb-2 font-semibold">{selected.name} · {roleLabel(selected.role)} · {selected.active ? "Acceso activo" : "Acceso suspendido"}</legend>
          <p>{selected.email}</p>
          {!!selected._count.timeEntries && <p className="font-semibold text-warn">Tiene un fichaje abierto. Suspender el acceso no lo cierra.</p>}
          {!!selected.assignedWorkOrders.length && <details>
            <summary className="tap cursor-pointer font-semibold">Partes que conserva asignados · {selected.assignedWorkOrders.length}</summary>
            {selected.assignedWorkOrders.map(o => <Link key={o.id} href={"/partes/" + o.id}
              className="tap flex items-center text-brand underline">{o.title}</Link>)}
          </details>}
          {selected.active ? <>
            <label className="tap flex items-center gap-2"><input type="radio" name="operation" value="revoke" required />Cerrar sesiones y permitir un nuevo acceso</label>
            <label className="tap flex items-center gap-2"><input type="radio" name="operation" value="suspend" required />Suspender el acceso hasta que se reactive</label>
            <p>Ambas opciones cierran las sesiones, desconectan los avisos push e invalidan los enlaces de recuperación. Se conservan partes y fichajes. Los datos locales sin conexión permanecen en el dispositivo.</p>
          </> : <>
            <input type="hidden" name="operation" value="restore" />
            <p>Podrá entrar de nuevo con su contraseña y volver a activar los avisos en cada dispositivo.</p>
          </>}
          <label className="tap flex items-center gap-2"><input type="checkbox" required name="confirm" value="yes" />Confirmo el cambio para {selected.name}</label>
          <Button type="submit" variant={selected.active ? "danger" : "primary"} size="sm">
            {pending ? "Guardando…" : selected.active ? "Aplicar cambio" : "Reactivar acceso"}
          </Button>
        </fieldset>
      </form>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {message && <p role="status" className="text-ok">{message}</p>}
    </Card>
  );
}
