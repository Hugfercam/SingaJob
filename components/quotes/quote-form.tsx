"use client";

import { useActionState, useState } from "react";

import { buttonClass, controlClass, Field } from "@/components/ui/primitives";
import { limits } from "@/lib/company/commercial";
import { createQuote, type QuoteFormState } from "@/lib/quotes/actions";

const initialState: QuoteFormState = null;

type ClientOption = { id: string; name: string };
type ProjectOption = { id: string; name: string; clientId: string };

/** Alta de presupuesto: cliente, obra opcional, título, validez e IVA. */
export function QuoteForm({
  clients,
  initialTerms = "",
  initialValidity = "",
  initialClientId,
  initialProjectId,
  projects,
}: {
  clients: ClientOption[];
  initialTerms?: string;
  initialValidity?: string;
  initialClientId?: string;
  initialProjectId?: string;
  projects: ProjectOption[];
}) {
  const [terms, setTerms] = useState(initialTerms);
  const [validity, setValidity] = useState(initialValidity);
  const [state, formAction, pending] = useActionState(
    createQuote,
    initialState,
  );
  const [clientId, setClientId] = useState(
    initialClientId === undefined
      ? clients[0]?.id ?? ""
      : clients.find((c) => c.id === initialClientId)?.id ?? "",
  );

  const clientProjects = projects.filter(
    (project) => project.clientId === clientId,
  );

  return (
    <form action={formAction} className="@container flex min-w-0 flex-col gap-4 rounded-card border border-line bg-surface p-panel shadow-card">
      <Field label="Cliente" htmlFor="clientId" required>
        <select
          id="clientId"
          name="clientId"
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
          required
          className={controlClass + " min-w-0"}
        >
          {!clientId && <option value="">Selecciona un cliente</option>}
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
            ? "Puedes continuar sin asociar una obra."
            : "Opcional."
        }
      >
        <select
          id="projectId"
          key={clientId}
          name="projectId"
          defaultValue={
            clientId === initialClientId
              ? clientProjects.find((project) => project.id === initialProjectId)?.id ?? ""
              : ""
          }
          className={controlClass + " min-w-0"}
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
          className={controlClass + " min-w-0"}
        />
      </Field>

      <div className="grid gap-3 @xs:grid-cols-2">
        <Field label="Válido hasta" htmlFor="validUntil">
          <input
            id="validUntil"
            name="validUntil"
            type="date"
            value={validity}
            onChange={event => setValidity(event.target.value)}
            className={controlClass + " min-w-0"}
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
            className={controlClass + " min-w-0"}
          />
        </Field>
      </div>

      <Field label="Condiciones del presupuesto" htmlFor="terms"
        hint="Puedes editar o borrar estos textos y la fecha para este presupuesto. No cambia la configuración de empresa.">
        <textarea id="terms" name="terms" rows={terms ? 6 : 3} maxLength={limits.terms}
          className={controlClass + " min-w-0"} value={terms} onChange={event => setTerms(event.target.value)}
          placeholder="Forma de pago y garantías (opcional)" />
      </Field>
      {(terms !== initialTerms || validity !== initialValidity) && (
        <button type="button" className={buttonClass({ variant: "ghost", className: "self-start" })}
          disabled={pending} onClick={() => { setTerms(initialTerms); setValidity(initialValidity); }}>
          Restaurar condiciones y fecha iniciales
        </button>
      )}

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
