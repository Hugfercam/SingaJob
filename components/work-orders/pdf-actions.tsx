"use client";

import { useState } from "react";

/**
 * Descargar y compartir el albarán.
 *
 * En el móvil se usa el menú del sistema (Web Share), que es como el técnico
 * manda el PDF por WhatsApp. Si el navegador no lo soporta, se descarga.
 */
export function PdfActions({
  workOrderId,
  title,
  disabled,
  clientEmail,
}: {
  workOrderId: string;
  title: string;
  disabled?: boolean;
  clientEmail?: string | null;
}) {
  const [state, setState] = useState<
    | { status: "idle" }
    | { status: "working" }
    | { status: "sent"; to: string }
    | { status: "error"; error: string }
  >({ status: "idle" });
  const [sending, setSending] = useState(false);

  async function sendToClient() {
    setSending(true);
    setState({ status: "idle" });

    try {
      const response = await fetch(`/api/partes/${workOrderId}/enviar`, {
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
          error: body.error ?? "No se pudo enviar el albarán.",
        });
        return;
      }

      setState({ status: "sent", to: body.to ?? "" });
    } catch {
      setState({ status: "error", error: "Sin conexión. Inténtalo de nuevo." });
    } finally {
      setSending(false);
    }
  }

  async function share() {
    setState({ status: "working" });

    try {
      const response = await fetch(`/api/partes/${workOrderId}/pdf`);

      if (!response.ok) {
        setState({ status: "error", error: "No se pudo generar el PDF." });
        return;
      }

      const blob = await response.blob();
      const file = new File([blob], "albaran.pdf", { type: "application/pdf" });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title });
        setState({ status: "idle" });
        return;
      }

      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setState({ status: "idle" });
    } catch {
      setState({ status: "error", error: "No se pudo compartir el PDF." });
    }
  }

  if (disabled) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      {state.status === "sent" ? (
        <p
          role="status"
          className="rounded-control bg-brand-soft px-3 py-2 text-sm text-brand"
        >
          Albarán enviado a {state.to}.
        </p>
      ) : null}

      {state.status === "error" ? (
        <p
          role="alert"
          className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <a
          href={`/api/partes/${workOrderId}/pdf`}
          className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-line/50"
        >
          Descargar albarán (PDF)
        </a>
        <button
          type="button"
          onClick={() => void share()}
          disabled={state.status === "working"}
          className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-line/50 disabled:opacity-60"
        >
          {state.status === "working" ? "Preparando…" : "Compartir"}
        </button>

        <button
          type="button"
          onClick={() => void sendToClient()}
          disabled={sending || !clientEmail}
          title={
            clientEmail
              ? `Enviar a ${clientEmail}`
              : "El cliente no tiene email en su ficha"
          }
          className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-line/50 disabled:opacity-50"
        >
          {sending ? "Enviando…" : "Enviar al cliente"}
        </button>
      </div>

      {clientEmail ? (
        <p className="text-xs text-ink-soft">Se enviará a {clientEmail}.</p>
      ) : (
        <p className="text-xs text-ink-soft">
          El cliente no tiene email en su ficha: añádelo para enviárselo desde
          aquí.
        </p>
      )}
    </div>
  );
}
