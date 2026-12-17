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
    <form action={formAction} className="@container flex flex-col gap-3 border-t border-line pt-4">
      <input type="hidden" name="quoteId" value={quoteId} />

      <h3 className="font-semibold text-brand">Nueva línea</h3>
      <div className="grid grid-cols-2 gap-2 @lg:grid-cols-[minmax(0,1fr)_5rem_7rem]">
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium col-span-2 @lg:col-span-1">
          Descripción
          <input
            name="description"
            required
            maxLength={160}
            placeholder="Qué incluye"
            aria-label="Descripción de la línea"
            className={controlClass}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
          Cantidad
          <input
            name="quantity"
            defaultValue="1"
            inputMode="decimal"
            placeholder="Cant."
            aria-label="Cantidad"
            className={controlClass}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
          Precio/ud. (€)
          <input
            name="unitPrice"
            inputMode="decimal"
            placeholder="€/ud"
            aria-label="Precio por unidad en euros"
            className={controlClass}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="tap flex items-center gap-1.5 text-sm text-ink">
          <input type="radio" name="kind" value="MATERIAL" defaultChecked />
          Material
        </label>
        <label className="tap flex items-center gap-1.5 text-sm text-ink">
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
