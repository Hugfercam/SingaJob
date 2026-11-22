"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { buttonClass } from "@/components/ui/primitives";

type State =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "sent"; to: string }
  | { status: "error"; message: string };

/** Descarga y envío del presupuesto al cliente. */
export function QuoteActions({
  quoteId,
  clientEmail,
  disabled,
}: {
  quoteId: string;
  clientEmail: string | null;
  disabled: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "idle" });

  async function send() {
    setState({ status: "sending" });

    try {
      const response = await fetch(`/api/presupuestos/${quoteId}/enviar`, {
        method: "POST",
      });
      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        to?: string;
        error?: string;
      };

      if (!response.ok || !body.ok) {
        setState({
          status: "error",
          message: body.error ?? "No se pudo enviar el presupuesto.",
        });
        return;
      }

      setState({ status: "sent", to: body.to ?? "" });
      router.refresh();
    } catch {
      setState({ status: "error", message: "Sin conexión. Inténtalo de nuevo." });
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {state.status === "sent" ? (
        <p
          role="status"
          className="rounded-control bg-brand-soft px-3 py-2 text-sm text-brand"
        >
          Presupuesto enviado a {state.to}.
        </p>
      ) : null}

      {state.status === "error" ? (
        <p
          role="alert"
          className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <a
          href={`/api/presupuestos/${quoteId}/pdf`}
          className={buttonClass({ variant: "secondary", size: "sm" })}
        >
          Descargar PDF
        </a>

        <button
          type="button"
          onClick={() => void send()}
          disabled={disabled || state.status === "sending" || !clientEmail}
          title={
            clientEmail
              ? `Enviar a ${clientEmail}`
              : "El cliente no tiene email en su ficha"
          }
          className={buttonClass({ variant: "secondary", size: "sm" })}
        >
          {state.status === "sending" ? "Enviando…" : "Enviar al cliente"}
        </button>
      </div>

      {clientEmail ? (
        <p className="text-xs text-ink-soft">Se enviará a {clientEmail}.</p>
      ) : (
        <p className="text-xs text-ink-soft">
          El cliente no tiene email: añádelo en su ficha para enviarlo.
        </p>
      )}
    </div>
  );
}
