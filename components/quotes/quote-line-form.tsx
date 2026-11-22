"use client";

import { useActionState } from "react";

import { buttonClass, controlClass } from "@/components/ui/primitives";
import { addQuoteLine, type QuoteLineState } from "@/lib/quotes/actions";

const initialState: QuoteLineState = null;

/** Alta de línea de presupuesto (material o mano de obra). */
export function QuoteLineForm({ quoteId }: { quoteId: string }) {
  const [state, formAction, pending] = useActionState(
    addQuoteLine,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="quoteId" value={quoteId} />

      <div className="grid grid-cols-[1fr_4.5rem_5.5rem] gap-2">
        <input
          name="description"
          required
          maxLength={160}
          placeholder="Qué incluye"
          aria-label="Descripción de la línea"
          className={controlClass}
        />
        <input
          name="quantity"
          defaultValue="1"
          inputMode="decimal"
          placeholder="Cant."
          aria-label="Cantidad"
          className={controlClass}
        />
        <input
          name="unitPrice"
          inputMode="decimal"
          placeholder="€/ud"
          aria-label="Precio por unidad en euros"
          className={controlClass}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-sm text-ink">
          <input type="radio" name="kind" value="MATERIAL" defaultChecked />
          Material
        </label>
        <label className="flex items-center gap-1.5 text-sm text-ink">
          <input type="radio" name="kind" value="LABOR" />
          Mano de obra
        </label>

        <button
          type="submit"
          disabled={pending}
          className={buttonClass({ variant: "secondary", className: "ml-auto" })}
        >
          {pending ? "Añadiendo…" : "Añadir línea"}
        </button>
      </div>

      {state && "error" in state ? (
        <p
          role="alert"
          className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
