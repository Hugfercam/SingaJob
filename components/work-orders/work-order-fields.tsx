"use client";

import { useState } from "react";
import { usePending, useQueueReady } from "@/components/offline/offline-indicator";

import type {
  FieldDefinition,
  WorkOrderValues,
} from "@/lib/work-orders/fields";
import { submit } from "@/lib/offline/submit";

const fieldClass =
  "tap w-full rounded-control border border-line bg-surface px-3 py-2 text-base text-ink outline-none transition-colors placeholder:text-ink-soft/70 focus:border-brand disabled:bg-line/40 disabled:text-ink-soft";

type State =
  | { status: "idle" | "saving" }
  | { status: "saved" }
  | { status: "rejected"; error: string; errors?: Record<string, string> };

function Control({
  field,
  value,
  disabled,
}: {
  field: FieldDefinition;
  value: WorkOrderValues[string] | undefined;
  disabled: boolean;
}) {
  const name = `field_${field.id}`;

  switch (field.type) {
    case "LONG_TEXT":
      return (
        <textarea
          id={name}
          name={name}
          rows={4}
          disabled={disabled}
          defaultValue={typeof value === "string" ? value : ""}
          className={fieldClass}
        />
      );

    case "NUMBER":
      return (
        <input
          id={name}
          name={name}
          type="number"
          step="any"
          inputMode="decimal"
          disabled={disabled}
          defaultValue={typeof value === "number" || typeof value === "string" ? value : ""}
          className={fieldClass}
        />
      );

    case "DATE":
      return (
        <input
          id={name}
          name={name}
          type="date"
          disabled={disabled}
          defaultValue={typeof value === "string" ? value : ""}
          className={fieldClass}
        />
      );

    case "SELECT":
      return (
        <select
          id={name}
          name={name}
          disabled={disabled}
          defaultValue={typeof value === "string" ? value : ""}
          className={fieldClass}
        >
          <option value="">— Elige —</option>
          {(field.options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );

    case "CHECKBOX":
      return (
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            id={name}
            name={name}
            type="checkbox"
            disabled={disabled}
            defaultChecked={value === true}
            className="size-4"
          />
          Sí
        </label>
      );

    case "CHECKLIST":
      return (
        <ChecklistField
          field={field}
          name={name}
          value={Array.isArray(value) ? value : []}
          disabled={disabled}
        />
      );

    default:
      return (
        <input
          id={name}
          name={name}
          type="text"
          disabled={disabled}
          defaultValue={typeof value === "string" ? value : ""}
          className={fieldClass}
        />
      );
  }
}

export function WorkOrderFields({
  workOrderId,
  fields,
  values,
  readOnly,
}: {
  workOrderId: string;
  fields: FieldDefinition[];
  values: WorkOrderValues;
  readOnly: boolean;
}) {
  const ready = useQueueReady();
  const latest = usePending(`/api/partes/${workOrderId}/valores`).at(-1);
  const local = !readOnly && latest?.body?.kind === "json"
    ? (latest.body.data as { values?: WorkOrderValues }).values
    : undefined;
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<State>({ status: "idle" });

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const raw: Record<string, unknown> = {};

    for (const field of fields) {
      const name = `field_${field.id}`;

      if (field.type === "CHECKBOX") {
        raw[field.id] = formData.get(name) === "on";
      } else if (field.type === "CHECKLIST") {
        raw[field.id] = formData
          .getAll(name)
          .filter((value): value is string => typeof value === "string");
      } else {
        raw[field.id] = String(formData.get(name) ?? "");
      }
    }

    setDirty(false);
    setState({ status: "saving" });

    const result = await submit({
      url: `/api/partes/${workOrderId}/valores`,
      body: { kind: "json", data: { values: raw } },
      label: "campos del parte",
    });

    if (result.status === "saved") {
      setState({ status: "saved" });
    } else if (result.status === "queued") {
      setState({ status: "idle" });
    } else {
      setState({
        status: "rejected",
        error: result.error,
        errors: result.errors,
      });
    }
  }

  return (
    <form data-part-pending={dirty || state.status === "saving" || state.status === "rejected"}
      onChange={() => setDirty(true)} onSubmit={handleSubmit} className="flex flex-col gap-4">
      {state.status === "rejected" ? (
        <p
          role="alert"
          className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      {fields.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-4 py-4 text-center text-sm text-ink-soft">
          Este parte no tiene campos: se creó sin plantilla.
        </p>
      ) : null}

      {local && <p className="text-sm text-warn">Hay campos pendientes de confirmar. Revisa la sincronización.</p>}
      <WorkOrderControls
        key={ready ? workOrderId : "loading"}
        fields={fields}
        values={local ?? values}
        readOnly={readOnly || !ready}
        errors={state.status === "rejected" ? state.errors : undefined}
      />

      {!dirty && state.status === "saved" ? (
        <p role="status" className="rounded-lg bg-brand-soft/60 px-3 py-2 text-sm text-brand">
          Guardado.
        </p>
      ) : null}

      {readOnly || !fields.length ? null : (
        <button
          type="submit"
          disabled={!ready || state.status === "saving"}
          className="tap inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-base font-medium text-paper transition-colors hover:bg-brand/90 disabled:opacity-50"
        >
          {state.status === "saving" ? "Guardando…" : dirty ? "Guardar cambios" : "Guardar"}
        </button>
      )}
    </form>
  );
}

/**
 * Lista de comprobación con progreso en vivo.
 *
 * Las casillas van controladas para poder enseñar «3 de 6» mientras se marca,
 * que es lo que hace útil una checklist en obra.
 */
function ChecklistField({
  field,
  name,
  value,
  disabled,
}: {
  field: FieldDefinition;
  name: string;
  value: string[];
  disabled: boolean;
}) {
  const options = field.options ?? [];
  const [picked, setPicked] = useState<string[]>(() =>
    options.filter((option) => value.includes(option)),
  );

  function toggle(option: string, checked: boolean) {
    setPicked((current) =>
      checked
        ? [...current, option]
        : current.filter((item) => item !== option),
    );
  }

  const missing = options.filter((option) => !picked.includes(option)).length;

  return (
    <div className="flex flex-col gap-2">
      <progress aria-label="Comprobaciones marcadas" max={options.length || 1} value={picked.length}
        className="h-2 w-full overflow-hidden rounded-full bg-line [&::-moz-progress-bar]:bg-accent-ink [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-accent-ink" />
      <ul className="flex flex-col gap-1">
        {options.map((option) => (
          <li key={option}>
            <label className="tap flex items-center gap-2.5 rounded-control border border-line px-3 py-2 text-sm text-ink has-checked:border-accent has-checked:bg-accent-soft">
              <input
                name={name}
                type="checkbox"
                value={option}
                disabled={disabled}
                checked={picked.includes(option)}
                onChange={(event) => toggle(option, event.target.checked)}
                className="size-5 shrink-0 accent-[var(--color-brand)]"
              />
              {option}
            </label>
          </li>
        ))}
      </ul>

      <p
        className={`tabular text-xs font-medium ${
          field.requireAll && missing > 0 ? "text-warn" : "text-ink-soft"
        }`}
      >
        {picked.length} de {options.length} marcados
        {field.requireAll
          ? missing > 0
            ? ` · faltan ${missing} para poder completar`
            : " · completo"
          : ""}
      </p>
    </div>
  );
}

/** Los controles se pueden probar fuera del formulario de guardado del parte. */
export function WorkOrderControls({
  fields,
  values,
  readOnly,
  errors,
}: {
  fields: FieldDefinition[];
  values: WorkOrderValues;
  readOnly: boolean;
  errors?: Record<string, string>;
}) {
  return (
    <>
      {fields.map((field) => {
        const error = errors?.[field.id];

        return (
          <div key={field.id} className="flex min-w-0 flex-col gap-1 wrap-anywhere">
            <label
              htmlFor={`field_${field.id}`}
              className="text-sm font-medium text-ink"
            >
              {field.label}
              {field.required ? (
                <span className="ml-0.5 text-danger" aria-hidden="true">
                  *
                </span>
              ) : null}
            </label>

            <Control field={field} value={values[field.id]} disabled={readOnly} />

            {field.help ? (
              <p className="text-xs text-ink-soft">{field.help}</p>
            ) : null}

            {error ? (
              <p className="text-xs text-danger" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
