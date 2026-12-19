"use client";

import { useActionState } from "react";

import { buttonClass, controlClass, Field } from "@/components/ui/primitives";
import {
  createClient,
  updateClient,
  type ClientFormState,
} from "@/lib/clients/actions";
import {
  CLIENT_STATUSES,
  CLIENT_TYPES,
  clientStatusLabel,
  clientTypeLabel,
} from "@/lib/clients/domain";

const fieldClass = controlClass;

type Defaults = {
  name?: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  status?: string;
  type?: string;
  nif?: string | null;
  source?: string | null;
  tags?: string[];
  contactName?: string | null;
  contactRole?: string | null;
  contactPhone?: string | null;
  ownerId?: string | null;
  nextFollowUpAt?: string | null;
  followUpKind?: string | null;
};

export function ClientForm({
  mode,
  clientId,
  defaults,
  owners = [],
}: {
  mode: "create" | "edit";
  clientId?: string;
  defaults?: Defaults;
  owners?: { id: string; name: string }[];
}) {
  const action = mode === "create" ? createClient : updateClient;
  const [state, formAction, pending] = useActionState(
    action,
    null as ClientFormState,
  );

  return (
    <form action={formAction} className="@container grid gap-4">
      {clientId ? (
        <input type="hidden" name="clientId" value={clientId} />
      ) : null}

      {state?.error ? (
        <p
          role="alert"
          className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-4 @3xl:grid-cols-2">
        <section className="@container flex min-w-0 flex-col gap-4 rounded-card border border-line bg-surface p-panel shadow-card">
          <h2 className="font-display text-xl font-semibold text-brand">Datos del cliente</h2>
          <Field label="Nombre o razón social" htmlFor="name" required>
            <input
              id="name"
              name="name"
              defaultValue={state?.values?.name ?? defaults?.name ?? ""}
              required
              maxLength={120}
              className={fieldClass}
            />
          </Field>

          <div className="grid gap-3 @xs:grid-cols-2">
            <Field label="Estado" htmlFor="status">
              <select
                id="status"
                name="status"
                defaultValue={defaults?.status ?? "POTENTIAL"}
                className={fieldClass}
              >
                {CLIENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {clientStatusLabel(status)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Tipo" htmlFor="type">
              <select
                id="type"
                name="type"
                defaultValue={defaults?.type ?? "PARTICULAR"}
                className={fieldClass}
              >
                {CLIENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {clientTypeLabel(type)}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Teléfono" htmlFor="phone">
            <input
              id="phone"
              name="phone"
              type="tel"
              defaultValue={defaults?.phone ?? ""}
              maxLength={40}
              className={fieldClass}
            />
          </Field>

          <Field label="Email" htmlFor="email">
            <input
              id="email"
              name="email"
              type="email"
              defaultValue={defaults?.email ?? ""}
              className={fieldClass}
            />
          </Field>

          <Field label="Dirección" htmlFor="address">
            <input
              id="address"
              name="address"
              defaultValue={defaults?.address ?? ""}
              maxLength={200}
              className={fieldClass}
            />
          </Field>

          <div className="grid gap-3 @xs:grid-cols-2">
            <Field label="NIF / CIF" htmlFor="nif">
              <input
                id="nif"
                name="nif"
                defaultValue={defaults?.nif ?? ""}
                maxLength={20}
                className={fieldClass}
              />
            </Field>

            <Field label="Origen" htmlFor="source" hint="Cómo llegó.">
              <input
                id="source"
                name="source"
                defaultValue={defaults?.source ?? ""}
                maxLength={60}
                className={fieldClass}
              />
            </Field>
          </div>

          <Field
            label="Etiquetas"
            htmlFor="tags"
            hint="Separadas por comas: urgente, comunidad, obra grande."
          >
            <input
              id="tags"
              name="tags"
              defaultValue={(defaults?.tags ?? []).join(", ")}
              className={fieldClass}
            />
          </Field>
        </section>
        <section className="@container flex min-w-0 flex-col gap-4 rounded-card border border-line bg-surface p-panel shadow-card">
          <h2 className="font-display text-xl font-semibold text-brand">Contacto y seguimiento</h2>
          <div className="grid gap-3 @xs:grid-cols-2">
            <Field label="Nombre" htmlFor="contactName">
              <input
                id="contactName"
                name="contactName"
                defaultValue={defaults?.contactName ?? ""}
                maxLength={120}
                className={fieldClass}
              />
            </Field>

            <Field label="Cargo" htmlFor="contactRole">
              <input
                id="contactRole"
                name="contactRole"
                defaultValue={defaults?.contactRole ?? ""}
                maxLength={120}
                className={fieldClass}
              />
            </Field>
          </div>

          <Field label="Teléfono del contacto" htmlFor="contactPhone">
            <input
              id="contactPhone"
              name="contactPhone"
              type="tel"
              defaultValue={defaults?.contactPhone ?? ""}
              maxLength={40}
              className={fieldClass}
            />
          </Field>

          <div className="grid gap-3 @xs:grid-cols-2">
            <Field label="Responsable" htmlFor="ownerId">
              <select
                id="ownerId"
                name="ownerId"
                defaultValue={defaults?.ownerId ?? ""}
                className={fieldClass}
              >
                <option value="">Sin responsable</option>
                {owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Seguimiento" htmlFor="nextFollowUpAt">
              <input
                id="nextFollowUpAt"
                style={{ scrollMarginTop: "9rem" }}
                name="nextFollowUpAt"
                type="date"
                defaultValue={defaults?.nextFollowUpAt ?? ""}
                className={fieldClass}
              />
            </Field>
          </div>

          <Field label="Tipo de seguimiento" htmlFor="followUpKind">
            <select id="followUpKind" name="followUpKind" defaultValue={defaults?.followUpKind ?? ""} className={fieldClass}>
              <option value="">Seguimiento general</option>
              <option value="CALL">Llamada</option>
              <option value="VISIT">Visita</option>
            </select>
          </Field>
          <Field label="Notas" htmlFor="notes">
            <textarea
              id="notes"
              name="notes"
              rows={3}
              defaultValue={defaults?.notes ?? ""}
              className={fieldClass}
            />
          </Field>
        </section>
      </div>

      <button
        type="submit"
        disabled={pending}
        className={buttonClass({ size: "lg", className: "w-full" })}
      >
        {pending
          ? "Guardando…"
          : mode === "create"
            ? "Crear cliente"
            : "Guardar cambios"}
      </button>
    </form>
  );
}
