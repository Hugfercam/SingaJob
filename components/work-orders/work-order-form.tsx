"use client";

import { useActionState, useState } from "react";

import {
  createWorkOrder,
  type CreateWorkOrderState,
} from "@/lib/work-orders/actions";

const fieldClass =
  "tap w-full rounded-control border border-line bg-surface px-3 py-2 text-base text-ink outline-none transition-colors placeholder:text-ink-soft/70 focus:border-brand";

type Option = { id: string; name: string };

export function WorkOrderForm({
  clients,
  initialClientId,
  initialProjectId,
  initialAssigneeId,
  initialTemplateId,
  projects,
  templates,
  users,
}: {
  clients: Option[];
  initialClientId?: string;
  initialProjectId?: string;
  initialAssigneeId?: string;
  initialTemplateId?: string;
  projects: { id: string; name: string; clientId: string }[];
  templates: Option[];
  users: { id: string; name: string; role: string }[];
}) {
  const [state, formAction, pending] = useActionState(
    createWorkOrder,
    null as CreateWorkOrderState,
  );
  const [clientId, setClientId] = useState(
    clients.find((client) => client.id === initialClientId)?.id ?? "",
  );

  const availableProjects = clientId
    ? projects.filter((project) => project.clientId === clientId)
    : [];

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state?.error ? (
        <p
          role="alert"
          className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Título del parte
        <input
          name="title"
          type="text"
          required
          placeholder="Reforma de baño, revisión de caldera…"
          className={fieldClass}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Cliente
        <select
          name="clientId"
          required
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
          className={fieldClass}
        >
          <option value="">— Elige —</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Obra (opcional)
        <select
          key={clientId}
          name="projectId"
          defaultValue={
            clientId === initialClientId
              ? availableProjects.find((project) => project.id === initialProjectId)?.id ?? ""
              : ""
          }
          disabled={availableProjects.length === 0}
          className={fieldClass}
        >
          <option value="">
            {clientId
              ? "Sin obra concreta"
              : "Elige primero un cliente"}
          </option>
          {availableProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Plantilla
        <select
          name="templateId"
          defaultValue={templates.find((template) => template.id === initialTemplateId)?.id ?? ""}
          className={fieldClass}
        >
          <option value="">Sin plantilla</option>
          {templates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.name}
            </option>
          ))}
        </select>
        <span className="text-xs font-normal text-ink-soft">
          Los campos del parte se copian de la plantilla al crearlo.
        </span>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Asignar a
        <select
          name="assignedToId"
          defaultValue={users.find((user) => user.id === initialAssigneeId)?.id ?? ""}
          className={fieldClass}
        >
          <option value="">Sin asignar</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        disabled={pending}
        className="mt-2 tap inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-base font-medium text-paper transition-colors hover:bg-brand/90 disabled:opacity-50"
      >
        {pending ? "Creando…" : "Crear parte"}
      </button>
    </form>
  );
}
