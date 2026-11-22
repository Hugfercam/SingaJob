"use client";

import { useActionState, useState } from "react";

import { buttonClass, controlClass, Field } from "@/components/ui/primitives";
import { createQuote, type QuoteFormState } from "@/lib/quotes/actions";

const initialState: QuoteFormState = null;

type ClientOption = { id: string; name: string };
type ProjectOption = { id: string; name: string; clientId: string };

/** Alta de presupuesto: cliente, obra opcional, título, validez e IVA. */
export function QuoteForm({
  clients,
  projects,
}: {
  clients: ClientOption[];
  projects: ProjectOption[];
}) {
  const [state, formAction, pending] = useActionState(
    createQuote,
    initialState,
  );
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");

  const clientProjects = projects.filter(
    (project) => project.clientId === clientId,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Cliente" htmlFor="clientId" required>
        <select
          id="clientId"
          name="clientId"
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
          required
          className={controlClass}
        >
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Obra"
        htmlFor="projectId"
        hint={
          clientProjects.length === 0
            ? "Ese cliente no tiene obras: se puede crear igualmente."
            : "Opcional."
        }
      >
        <select
          id="projectId"
          name="projectId"
          defaultValue=""
          className={controlClass}
          disabled={clientProjects.length === 0}
        >
          <option value="">Sin obra concreta</option>
          {clientProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Título" htmlFor="title" required>
        <input
          id="title"
          name="title"
          required
          maxLength={140}
          placeholder="Reforma de baño completo"
          className={controlClass}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Válido hasta" htmlFor="validUntil">
          <input
            id="validUntil"
            name="validUntil"
            type="date"
            className={controlClass}
          />
        </Field>

        <Field label="IVA (%)" htmlFor="taxRate">
          <input
            id="taxRate"
            name="taxRate"
            type="number"
            min={0}
            max={100}
            defaultValue={21}
            className={controlClass}
          />
        </Field>
      </div>

      {state?.error ? (
        <p
          role="alert"
          className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className={buttonClass({ size: "lg", className: "w-full" })}
      >
        {pending ? "Creando…" : "Crear presupuesto"}
      </button>
    </form>
  );
}
