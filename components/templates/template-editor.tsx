"use client";

import { useActionState, useState } from "react";

import { saveTemplate, type TemplateFormState } from "@/lib/templates/actions";
import {
  FIELD_TYPES,
  MAX_FIELDS,
  MAX_OPTION,
  MAX_OPTIONS,
  type FieldDefinition,
  type FieldType,
} from "@/lib/work-orders/fields";

import { buttonClass, Card, controlClass, SectionTitle } from "@/components/ui/primitives";
import { WorkOrderControls } from "@/components/work-orders/work-order-fields";

const moveClass = "tap min-w-11 rounded-control border border-line text-brand disabled:opacity-40";

const TYPE_LABELS: Record<FieldType, string> = {
  TEXT: "Texto",
  LONG_TEXT: "Texto largo",
  NUMBER: "Número",
  DATE: "Fecha",
  SELECT: "Selección",
  CHECKBOX: "Casilla",
  CHECKLIST: "Lista de comprobación",
};

function newField(): FieldDefinition {
  return {
    id: `f_${Math.random().toString(36).slice(2, 8)}`,
    type: "TEXT",
    label: "",
    required: false,
  };
}

export function TemplateEditor({
  templateId,
  initialName,
  initialDescription,
  initialFields,
}: {
  templateId?: string;
  initialName: string;
  initialDescription: string;
  initialFields: FieldDefinition[];
}) {
  const [state, formAction, pending] = useActionState(
    saveTemplate,
    null as TemplateFormState,
  );
  const [fields, setFields] = useState<FieldDefinition[]>(initialFields);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);

  const [preview, setPreview] = useState(false);
  const [reset, setReset] = useState(0);
  const [optionsText, setOptionsText] = useState<Record<string, string>>({});

  function updateField(id: string, patch: Partial<FieldDefinition>) {
    setFields((current) =>
      current.map((field) => (field.id === id ? { ...field, ...patch } : field)),
    );
  }

  function moveField(index: number, direction: -1 | 1) {
    setFields((current) => {
      const target = index + direction;

      if (target < 0 || target >= current.length) {
        return current;
      }

      const copy = [...current];
      const [item] = copy.splice(index, 1);

      if (item) {
        copy.splice(target, 0, item);
      }

      return copy;
    });
  }

  const invalid = fields.findIndex((field) => {
    if (!field.label.trim()) return true;
    if (field.type !== "SELECT" && field.type !== "CHECKLIST") return false;
    const options = field.options ?? [];
    return !options.length || options.length > MAX_OPTIONS ||
      options.some((option) => option.length > MAX_OPTION) || new Set(options).size !== options.length;
  });

  function appendField() {
    const next = newField();
    setFields((current) => [...current, next]);
    requestAnimationFrame(() => document.getElementById("label-" + next.id)?.focus());
  }

  return (
    <div id="editor" className="@container scroll-mt-24">
      <div className="sticky top-24 z-[1] mb-4 grid grid-cols-2 gap-1 rounded-control border border-line bg-surface p-1 shadow-card @3xl:hidden">
        {["Editar", "Vista previa"].map((label, index) => (
          <button key={label} type="button" aria-pressed={preview === (index === 1)}
            onClick={(event) => {
              setPreview(index === 1);
              event.currentTarget.closest("#editor")?.scrollIntoView();
            }}
            className={`tap rounded-control px-2 text-sm font-semibold ${preview === (index === 1) ? "bg-brand text-paper" : "text-brand"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 items-start gap-6 @3xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <form action={formAction} className={`${preview ? "hidden" : "flex"} min-w-0 flex-col gap-5 @3xl:flex`}>
          <input type="hidden" name="templateId" value={templateId ?? ""} />
          <input type="hidden" name="fields" value={JSON.stringify(fields)} />
          <Card className="flex flex-col gap-4 p-panel">
            <label className="flex flex-col gap-1 text-sm font-medium">
              Nombre de la plantilla
              <input name="name" required maxLength={120} value={name}
                placeholder="Ej. Revisión de caldera"
                onChange={(event) => setName(event.target.value)} className={controlClass} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Descripción (opcional)
              <textarea name="description" rows={2} maxLength={400} value={description}
                onChange={(event) => setDescription(event.target.value)} className={controlClass} />
            </label>
          </Card>

          <section className="flex flex-col gap-3">
            <SectionTitle action={
              <button type="button" onClick={appendField} disabled={fields.length >= MAX_FIELDS}
                className={buttonClass({ variant: "secondary", size: "sm" })}>
                + Añadir campo
              </button>
            }>Campos ({fields.length})</SectionTitle>

            {!fields.length && (
              <p className="rounded-card border border-dashed border-control p-panel text-sm text-ink-soft">
                Añade el primer campo para empezar a preparar el parte.
              </p>
            )}
            <ol className="grid grid-cols-1 gap-3">
              {fields.map((field, index) => {
                const needsOptions = field.type === "SELECT" || field.type === "CHECKLIST";
                return (
                  <li key={field.id} className="@container flex min-w-0 flex-col gap-3 rounded-card border border-line bg-surface p-panel shadow-card">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-brand">Campo {index + 1}</h3>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => moveField(index, -1)} disabled={index === 0}
                          aria-label={`Subir el campo ${index + 1}`} className={moveClass}>↑</button>
                        <button type="button" onClick={() => moveField(index, 1)} disabled={index === fields.length - 1}
                          aria-label={`Bajar el campo ${index + 1}`} className={moveClass}>↓</button>
                        <button type="button" aria-label={`Quitar el campo ${index + 1}`}
                          onClick={() => setFields((current) => current.filter((item) => item.id !== field.id))}
                          className="tap px-2 text-sm font-medium text-danger hover:underline">Quitar</button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 @lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
                      <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
                        Etiqueta
                        <input id={"label-" + field.id} required maxLength={120} value={field.label}
                          onChange={(event) => updateField(field.id, { label: event.target.value })}
                          placeholder="Ej. Trabajo realizado" aria-label={`Etiqueta del campo ${index + 1}`}
                          className={controlClass + " scroll-mt-48"} />
                      </label>
                      <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
                        Tipo
                        <select value={field.type} onChange={(event) => updateField(field.id, { type: event.target.value as FieldType })}
                          aria-label={`Tipo del campo ${index + 1}`} className={controlClass}>
                          {FIELD_TYPES.map((type) => <option key={type} value={type}>{TYPE_LABELS[type]}</option>)}
                        </select>
                      </label>
                    </div>
                    {needsOptions && (
                      <label className="flex flex-col gap-1 text-sm font-medium">
                        Opciones separadas por comas
                        <textarea rows={2} required aria-label={`Opciones del campo ${index + 1}`}
                          value={optionsText[field.id] ?? field.options?.join(", ") ?? ""}
                          onChange={(event) => {
                            const text = event.target.value;
                            setOptionsText((current) => ({ ...current, [field.id]: text }));
                            updateField(field.id, { options: text.split(",").map((option) => option.trim()).filter(Boolean) });
                          }} className={controlClass} />
                      </label>
                    )}
                    <label className="flex flex-col gap-1 text-sm font-medium">
                      Ayuda al técnico (opcional)
                      <input maxLength={200} value={field.help ?? ""}
                        onChange={(event) => updateField(field.id, { help: event.target.value })}
                        className={controlClass} />
                    </label>
                    <div className="flex flex-wrap gap-x-5 text-sm">
                      <label className="tap flex items-center gap-2">
                        <input type="checkbox" checked={field.required} className="size-5 shrink-0 accent-brand"
                          onChange={(event) => updateField(field.id, {
                            required: event.target.checked,
                            ...(!event.target.checked && field.type === "CHECKLIST" ? { requireAll: false } : {}),
                          })} />
                        Obligatorio
                      </label>
                      {field.type === "CHECKLIST" && (
                        <label className="tap flex items-center gap-2">
                          <input type="checkbox" checked={field.requireAll === true} className="size-5 shrink-0 accent-brand"
                            onChange={(event) => updateField(field.id, {
                              requireAll: event.target.checked,
                              ...(event.target.checked ? { required: true } : {}),
                            })} />
                          Exigir todos los puntos al cerrar el parte
                        </label>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {invalid >= 0 && (
            <p className="rounded-control bg-warn/10 p-3 text-sm text-warn">
              Campo {invalid + 1} · {!fields[invalid].label.trim() ? "Escribe una etiqueta." :
                `Añade entre 1 y ${MAX_OPTIONS} opciones distintas de hasta ${MAX_OPTION} caracteres cada una.`}
            </p>
          )}
          {fields.length >= MAX_FIELDS && <p className="text-sm text-ink-soft">Máximo de {MAX_FIELDS} campos por plantilla.</p>}
          {state?.error && <p role="alert" className="rounded-control bg-danger/10 p-3 text-sm text-danger">{state.error}</p>}
          <div className="flex flex-wrap gap-2">
            {fields.length > 0 && fields.length < MAX_FIELDS && (
              <button type="button" onClick={appendField} className={buttonClass({ variant: "secondary" })}>+ Añadir campo</button>
            )}
            <button type="submit" disabled={pending || invalid >= 0 || !fields.length}
              className={buttonClass({ className: "flex-auto" })}>
              {pending ? "Guardando…" : "Guardar plantilla"}
            </button>
          </div>
        </form>

        <aside className={`${preview ? "flex" : "hidden"} min-w-0 flex-col gap-3 @3xl:sticky @3xl:top-32 @3xl:flex`}>
          <SectionTitle action={
            <button type="button" className="tap text-sm font-medium text-brand underline"
              onClick={() => setReset((value) => value + 1)}>Reiniciar prueba</button>
          }>Vista previa</SectionTitle>
          <div className="mx-auto w-full max-w-[390px] overflow-hidden rounded-[1.75rem] border-[5px] border-brand bg-surface shadow-card">
            <div className="bg-brand px-4 pt-2 pb-4 text-paper">
              <p className="text-xs font-medium tracking-widest text-accent-light uppercase">Parte de trabajo</p>
              <p className="mt-1 font-display text-xl leading-tight font-semibold">{name.trim() || "Nueva plantilla"}</p>
            </div>
            <div key={reset} className="flex flex-col gap-4 overflow-y-auto p-4 @3xl:max-h-[max(14rem,calc(100dvh-24rem))]">
              {!fields.length && <p className="text-sm text-ink-soft">Aquí aparecerán los campos que añadas.</p>}
              {fields.map((field, index) => (
                <WorkOrderControls key={JSON.stringify([field.id, field.type, field.options])}
                  fields={[{ ...field, label: field.label.trim() || "Campo " + (index + 1),
                    options: field.options ? [...new Set(field.options)] : undefined }]}
                  values={{}} readOnly={false} />
              ))}
            </div>
          </div>
          <p className="text-center text-xs text-ink-soft">Prueba el formulario. Las respuestas no se guardan.</p>
        </aside>
      </div>
    </div>
  );
}
