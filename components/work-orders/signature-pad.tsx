"use client";

import { usePending } from "@/components/offline/offline-indicator";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { AttachmentKind } from "@/lib/generated/prisma/client";
import { newOperationId } from "@/lib/offline/outbox";
import { submit } from "@/lib/offline/submit";

const WIDTH = 600;
const HEIGHT = 200;

/**
 * Firma a mano en pantalla.
 *
 * El PNG se genera en el propio canvas y se envía como un adjunto más, así que
 * también funciona sin conexión: se guarda como `Blob` en la cola.
 */
export function SignaturePad({
  workOrderId,
  kind,
  title,
}: {
  workOrderId: string;
  kind: AttachmentKind;
  title: string;
}) {
  const pending = usePending(`/api/partes/${workOrderId}/adjuntos`).some(op =>
    op.body?.kind === "form" && op.body.entries.some(entry => entry.name === "kind" && entry.value === kind),
  );
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);
  const [state, setState] = useState<
    | { status: "idle" }
    | { status: "saving" }
    | { status: "error"; error: string }
  >({ status: "idle" });

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const ratio = window.devicePixelRatio || 1;
    canvas.width = WIDTH * ratio;
    canvas.height = HEIGHT * ratio;

    const context = canvas.getContext("2d");

    if (context) {
      context.scale(ratio, ratio);
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, WIDTH, HEIGHT);
      context.lineWidth = 2.2;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.strokeStyle = "#111111";
    }
  }, []);

  const point = useCallback((event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return { x: 0, y: 0 };
    }

    const rect = canvas.getBoundingClientRect();

    return {
      x: ((event.clientX - rect.left) / rect.width) * WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
    };
  }, []);

  function start(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || state.status === "saving") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;

    const context = canvasRef.current?.getContext("2d");
    const { x, y } = point(event);

    context?.beginPath();
    context?.moveTo(x, y);
  }

  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || !event.isPrimary) {
      return;
    }

    const context = canvasRef.current?.getContext("2d");
    const { x, y } = point(event);

    context?.lineTo(x, y);
    context?.stroke();
    setHasInk(true);
  }

  function end() {
    drawing.current = false;
  }

  function clear() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, WIDTH, HEIGHT);
    setHasInk(false);
  }

  async function save() {
    const canvas = canvasRef.current;

    if (!canvas || !hasInk) {
      setState({ status: "error", error: "La firma está vacía." });
      return;
    }

    setState({ status: "saving" });

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((value) => resolve(value), "image/png");
    });

    if (!blob) {
      setState({ status: "error", error: "No se pudo preparar la firma." });
      return;
    }

    const result = await submit({
      url: `/api/partes/${workOrderId}/adjuntos`,
      body: {
        kind: "form",
        entries: [
          {
            name: "file",
            value: new File([blob], "firma.png", { type: "image/png" }),
          },
          { name: "kind", value: kind },
          { name: "operationId", value: newOperationId() },
        ],
      },
      label: title.toLowerCase(),
    });

    if (result.status === "rejected") {
      setState({ status: "error", error: result.error });
      return;
    }

    dialog.current?.close();
    clear();
    setState({ status: "idle" });
    if (result.status === "saved") router.refresh();
  }

  const busy = state.status === "saving";
  return (
    <div data-part-pending={busy || hasInk}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-ink">{title}</p>
        {pending ? (
          <p role="status" className="rounded-control bg-warn/10 p-2 text-sm text-warn">
            Firma local. Consulta la sincronización.
          </p>
        ) : (
          <button type="button" aria-haspopup="dialog" aria-label={title}
            onClick={() => dialog.current?.showModal()}
            className="tap rounded-control bg-brand px-4 font-semibold text-paper">
            Firmar
          </button>
        )}
      </div>
      <dialog ref={dialog} aria-label={title}
        onCancel={(event) => {
          if (busy) event.preventDefault();
          else clear();
        }}
        onClose={() => {
          if (state.status === "error") setState({ status: "idle" });
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col gap-3 overscroll-contain bg-paper p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-ink open:flex">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">{title}</h2>
          <button type="button" disabled={busy} className="tap px-2 font-semibold text-brand"
            onClick={() => {
              clear();
              dialog.current?.close();
            }}>Cancelar</button>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-2">
          <p className="text-sm text-ink-soft portrait:block landscape:hidden">Gira el móvil para firmar con más espacio.</p>
          <canvas
            ref={canvasRef}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end}
            aria-label={title}
            className="aspect-[3/1] w-full max-w-[clamp(15rem,calc(300dvh-33rem),64rem)] touch-none rounded-card bg-white shadow-card outline outline-line"
          />
        </div>
        {state.status === "error" && (
          <p role="alert" className="text-sm text-danger">{state.error}</p>
        )}
        <div className="mx-auto flex w-full max-w-xl gap-2">
          <button type="button" onClick={clear} disabled={busy || !hasInk}
            className="tap rounded-control border border-control px-3 text-brand disabled:opacity-50">
            Limpiar
          </button>
          <button type="button" onClick={save} disabled={busy || !hasInk}
            className="tap flex-1 rounded-control bg-brand px-3 py-2 font-semibold text-paper disabled:opacity-50">
            {busy ? "Guardando…" : "Guardar firma"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
