"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { noteLimit } from "@/lib/email/document-note";
import { Button, buttonClass, controlClass } from "./primitives";

type State =
  | { status: "idle" | "sharing" | "sending" }
  | { status: "sent"; to: string }
  | { status: "error"; message: string };

type Props = {
  source: "partes" | "presupuestos";
  id: string;
  clientEmail?: string | null;
  allowSend: boolean;
  shareTitle?: string;
};

export function DocumentActions({ source, id, clientEmail, allowSend, shareTitle }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const base = `/api/${source}/${id}`;
  const name = source === "partes" ? "albarán" : "presupuesto";
  const busy = state.status === "sending" || state.status === "sharing";

  async function send() {
    dialog.current?.close();
    if (!clientEmail || !allowSend || busy) return;
    setState({ status: "sending" });
    try {
      const response = await fetch(`${base}/enviar`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) {
        setState({
          status: "error",
          message: typeof body?.error === "string" ? body.error : `No se pudo confirmar el envío del ${name}.`,
        });
        return;
      }
      setNote("");
      setState({ status: "sent", to: body.to || clientEmail });
      if (source === "presupuestos") router.refresh();
    } catch {
      setState({ status: "error", message: "No pudimos confirmar el envío. Comprueba la conexión y revisa el estado antes de repetirlo." });
    }
  }

  async function share() {
    setState({ status: "sharing" });
    try {
      const response = await fetch(`${base}/pdf`);
      if (!response.ok || !response.headers.get("content-type")?.includes("application/pdf")) {
        setState({ status: "error", message: "No se pudo preparar el PDF. Inténtalo de nuevo." });
        return;
      }
      const file = new File([await response.blob()], "albaran.pdf", { type: "application/pdf" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: shareTitle });
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      }
      setState({ status: "idle" });
    } catch (error) {
      setState(error instanceof DOMException && error.name === "AbortError"
        ? { status: "idle" }
        : { status: "error", message: "No se pudo compartir. Puedes descargar el PDF e intentarlo de nuevo." });
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3 wrap-anywhere">
      <div className="flex flex-wrap gap-2">
        <a href={`${base}/pdf`} className={buttonClass({ variant: "secondary", size: "sm", className: "grow" })}>
          Descargar PDF
        </a>
        {shareTitle !== undefined && (
          <Button type="button" className="grow" variant="secondary" size="sm" onClick={share} disabled={busy}>
            Compartir
          </Button>
        )}
        {allowSend && (
          <Button type="button" className="grow" size="sm" onClick={() => dialog.current?.showModal()} disabled={busy || !clientEmail}>
            {state.status === "sent" ? "Volver a enviar" : "Enviar al cliente"}
          </Button>
        )}
      </div>
      {busy && (
        <p role="status" className="text-sm font-semibold text-brand">
          {state.status === "sending" ? "Enviando el documento…" : "Preparando el PDF…"}
        </p>
      )}
      {state.status === "error" && (
        <p role="alert" className="rounded-control bg-danger/10 p-3 text-sm text-danger">{state.message}</p>
      )}
      {state.status === "sent" && (
        <p role="status" className="rounded-control bg-accent-soft p-3 text-sm text-accent-ink">
          {source === "partes" ? "Albarán" : "Presupuesto"} enviado a {state.to}.
        </p>
      )}
      {allowSend && state.status === "idle" && (
        <p className="text-sm text-ink-soft">
          {clientEmail ? `Destinatario · ${clientEmail}` : "Falta el correo en la ficha del cliente. Puedes descargar el PDF."}
        </p>
      )}
      {allowSend && clientEmail && (
        <dialog ref={dialog} onCancel={() => setNote("")} aria-label={`Enviar ${name}`}
          className="m-auto max-h-[90dvh] w-[min(92vw,26rem)] overflow-y-auto rounded-card bg-surface p-5 text-ink backdrop:bg-brand/60">
          <h2 className="font-display text-2xl font-semibold">¿Enviar el {name}?</h2>
          <p className="my-4 text-sm">El PDF se enviará a <strong>{clientEmail}</strong>.</p>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Mensaje para el cliente (opcional)
            <textarea className={controlClass + " min-w-0"} rows={4} maxLength={noteLimit} value={note}
              onChange={event => setNote(event.target.value)} placeholder="Añade un detalle sobre este trabajo." />
          </label>
          <div className="mt-1 mb-4 flex justify-between gap-2 text-xs text-ink-soft">
            <span>Solo se incluirá en este correo. El PDF no cambia.</span>
            <span className="shrink-0">{note.length} / {noteLimit}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => { setNote(""); dialog.current?.close(); }}>Cancelar</Button>
            <Button type="button" onClick={send} disabled={busy}>Enviar PDF</Button>
          </div>
        </dialog>
      )}
    </div>
  );
}
