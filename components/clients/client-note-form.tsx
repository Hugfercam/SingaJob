"use client";

import { useActionState, useEffect, useRef } from "react";

import { buttonClass, controlClass } from "@/components/ui/primitives";
import { addClientNote, type NoteFormState } from "@/lib/clients/actions";
import { NOTE_KINDS, noteKindLabel } from "@/lib/clients/domain";

const initialState: NoteFormState = null;

/** Registrar una llamada, visita, correo o nota en la ficha del cliente. */
export function ClientNoteForm({ clientId }: { clientId: string }) {
  const [state, formAction, pending] = useActionState(
    addClientNote,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state && "ok" in state) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="clientId" value={clientId} />

      <div className="flex flex-wrap gap-1.5">
        {NOTE_KINDS.map((kind, index) => (
          <label
            key={kind}
            className="tap inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-ink-soft has-checked:border-brand has-checked:bg-brand has-checked:text-paper"
          >
            <input
              type="radio"
              name="kind"
              value={kind}
              defaultChecked={index === 0}
              className="sr-only"
            />
            {noteKindLabel(kind)}
          </label>
        ))}
      </div>

      <textarea
        name="body"
        required
        maxLength={2000}
        rows={2}
        placeholder="Qué ha pasado: «Llamada, pide presupuesto para el baño»"
        aria-label="Qué ha pasado"
        className={controlClass}
      />

      {state && "error" in state ? (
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
        className={buttonClass({ variant: "secondary", className: "self-end" })}
      >
        {pending ? "Guardando…" : "Registrar"}
      </button>
    </form>
  );
}

