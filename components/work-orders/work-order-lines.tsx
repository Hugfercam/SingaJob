"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { buttonClass, controlClass } from "@/components/ui/primitives";
import { newOperationId } from "@/lib/offline/outbox";
import { submit } from "@/lib/offline/submit";
import type { LineRow } from "@/lib/work-orders/lines";
import { formatCents, formatQuantity } from "@/lib/work-orders/money";

type State =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "queued" }
  | { status: "error"; message: string };

/**
 * Materiales y mano de obra del parte.
 *
 * Funciona sin conexión: las altas y los borrados pasan por la cola, con
 * `operationId` para no duplicar si se reintenta.
 */
export function WorkOrderLines({
  workOrderId,
  lines,
  readOnly,
}: {
  workOrderId: string;
  lines: LineRow[];
  readOnly: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "idle" });
  const [kind, setKind] = useState<"MATERIAL" | "LABOR">("MATERIAL");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

  const total = lines.reduce((sum, line) => sum + line.totalCents, 0);

  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState({ status: "saving" });

    const result = await submit({
      url: `/api/partes/${workOrderId}/lineas`,
      body: {
        kind: "json",
        data: {
          kind,
          description,
          quantity,
          unitPrice,
          operationId: newOperationId(),
        },
      },
      label: "línea de material",
    });

    if (result.status === "rejected") {
      setState({ status: "error", message: result.error });
      return;
    }

    if (result.status === "queued") {
      setState({ status: "queued" });
      setDescription("");
      setUnitPrice("");
      setQuantity("1");
      return;
    }

    setState({ status: "idle" });
    setDescription("");
    setUnitPrice("");
    setQuantity("1");
    router.refresh();
  }

  async function remove(id: string) {
    setRemoving(id);
    setState({ status: "idle" });

    const result = await submit({
      url: `/api/partes/${workOrderId}/lineas/${id}`,
      method: "DELETE",
      label: "borrar línea",
    });

    setRemoving(null);

    if (result.status === "rejected") {
      setState({ status: "error", message: result.error });
      return;
    }

    if (result.status === "queued") {
      setState({ status: "queued" });
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {lines.length === 0 ? (
        <p className="text-sm text-ink-soft">
          Sin materiales ni mano de obra apuntados.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {lines.map((line) => (
            <li key={line.id} className="flex items-start justify-between gap-3 py-2">
              <span className="flex min-w-0 flex-col">
                <span className="wrap-anywhere text-sm font-medium text-ink">
                  {line.description}
                </span>
                <span className="tabular text-xs text-ink-soft">
                  {line.kind === "LABOR" ? "Mano de obra" : "Material"} ·{" "}
                  {formatQuantity(line.quantity)} ×{" "}
                  {formatCents(line.unitPriceCents)}
                </span>
              </span>

              <span className="flex shrink-0 items-center gap-3">
                <span className="tabular text-sm font-semibold text-ink">
                  {formatCents(line.totalCents)}
                </span>
                {readOnly ? null : (
                  <button
                    type="button"
                    onClick={() => void remove(line.id)}
                    disabled={removing === line.id}
                    className="tap text-xs font-medium text-danger underline underline-offset-2 disabled:opacity-50"
                  >
                    {removing === line.id ? "…" : "Quitar"}
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="tabular flex items-baseline justify-between border-t border-line pt-2 text-sm">
        <span className="text-ink-soft">Total</span>
        <span className="text-lg font-semibold text-ink">{formatCents(total)}</span>
      </p>

      {state.status === "error" ? (
        <p
          role="alert"
          className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.message}
        </p>
      ) : null}

      {state.status === "queued" ? (
        <p className="rounded-control bg-warn/10 px-3 py-2 text-sm text-warn">
          Línea guardada en el dispositivo. Se enviará al recuperar la conexión.
        </p>
      ) : null}

      {readOnly ? null : (
        <form onSubmit={add} data-part-pending={Boolean(description || unitPrice || quantity !== "1" || removing || state.status === "saving")}>
          <fieldset disabled={state.status === "saving"} className="flex min-w-0 flex-col gap-3">
            <div className="grid grid-cols-2 gap-3 text-sm font-medium sm:grid-cols-4">
              <label className="col-span-2">Descripción
                <input
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={kind === "MATERIAL" ? "Ej. Tubo de cobre" : "Ej. Instalación"}
                  aria-label="Descripción de la línea"
                  required
                  maxLength={120}
                  className={controlClass}
                />
              </label>
              <label>Cantidad
                <input
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  inputMode="decimal"
                  placeholder="Cant."
                  aria-label="Cantidad"
                  className={controlClass}
                />
              </label>
              <label>Precio (€ / ud.)
                <input
                  value={unitPrice}
                  onChange={(event) => setUnitPrice(event.target.value)}
                  inputMode="decimal"
                  placeholder="€/ud"
                  aria-label="Precio por unidad en euros"
                  className={controlClass}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="tap flex grow items-center justify-center gap-1.5 rounded-control border border-line px-1 text-sm text-ink has-checked:bg-accent-soft">
                <input
                  type="radio"
                  name="kind"
                  checked={kind === "MATERIAL"}
                  onChange={() => setKind("MATERIAL")}
                />
                Material
              </label>
              <label className="tap flex grow items-center justify-center gap-1.5 rounded-control border border-line px-1 text-sm text-ink has-checked:bg-accent-soft">
                <input
                  type="radio"
                  name="kind"
                  checked={kind === "LABOR"}
                  onChange={() => setKind("LABOR")}
                />
                Mano de obra
              </label>

              <button
                type="submit"
                disabled={state.status === "saving"}
                className={buttonClass({ variant: "secondary", className: "w-full sm:w-auto" })}
              >
                {state.status === "saving" ? "Añadiendo…" : "Añadir línea"}
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
