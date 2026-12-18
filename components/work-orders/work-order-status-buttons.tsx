"use client";

import type { CheckOptions, CheckInput } from "@/lib/work-orders/site-check";
import { SitePrompt } from "./site-prompt";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { usePending } from "@/components/offline/offline-indicator";
import { pendingStatus } from "@/lib/offline/sync";
import { Button } from "@/components/ui/primitives";
import type { WorkOrderStatus } from "@/lib/generated/prisma/client";
import { submit } from "@/lib/offline/submit";

export function WorkOrderStatusButtons({
  workOrderId,
  status,
  canCancel, owner, siteOptions,
}: {
  workOrderId: string;
  status: WorkOrderStatus;
  canCancel: boolean;
  owner: string;
  siteOptions: CheckOptions | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<"COMPLETED" | "CANCELLED">("COMPLETED");
  const [unfinished, setUnfinished] = useState<HTMLElement | null>(null);

  function review(next: typeof target) {
    setTarget(next);
    setUnfinished(document.querySelector<HTMLElement>('[data-part-pending="true"]'));
    dialog.current?.showModal();
  }

  const changes = usePending(`/api/partes/${workOrderId}/estado`);
  const local = changes.at(-1);
  const started = local && pendingStatus(local) === "IN_PROGRESS";
  const canStart = status === "PENDING" && !started;
  const router = useRouter();
  const [state, setState] = useState<
    { status: "idle" | "saving" } | { status: "error"; error: string }
  >({ status: "idle" });

  const [prompt, setPrompt] = useState<"IN_PROGRESS" | "COMPLETED" | null>(null);

  async function change(target: WorkOrderStatus, check?: CheckInput) {
    if (!check && siteOptions && (target === "IN_PROGRESS" || target === "COMPLETED") &&
        (target === "IN_PROGRESS" ? siteOptions.start : siteOptions.end)) {
      setPrompt(target);
      return;
    }
    setState({ status: "saving" });

    const result = await submit({
      url: `/api/partes/${workOrderId}/estado`,
      body: { kind: "json", data: { status: target, ...(check && { check }) } },
      label: target === "IN_PROGRESS" ? "Inicio de parte" : target === "COMPLETED" ? "Cierre de parte" : "Cancelación",
    });

    if (result.status === "saved") {
      setState({ status: "idle" });
      router.refresh();
      return;
    }

    if (result.status === "queued") {
      setState({ status: "idle" });
      return;
    }

    setState({ status: "error", error: result.error });
  }

  const busy = state.status === "saving";
  const closing = target === "COMPLETED";

  return (
    <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-10 flex flex-col gap-2 rounded-card border border-line bg-surface p-2 shadow-lg lg:bottom-4">
      {state.status === "error" ? (
        <p
          role="alert"
          className="max-h-[25dvh] overflow-y-auto rounded-control bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      {local ? (
        <p role="status" className="rounded-control bg-warn/10 px-3 py-2 text-sm text-warn">
          {local.issue ? "Revisa la sincronización antes de continuar." : started ? "Inicio pendiente de confirmación." : "Cambio de estado pendiente de confirmación."}
        </p>
      ) : null}

      {(!local || (started && !local.issue)) && (
        <div className="flex gap-2">
          <Button type="button" className="flex-1" disabled={busy}
            onClick={() => canStart ? void change("IN_PROGRESS") : review("COMPLETED")}>
            {busy ? "Un momento…" : canStart ? "Empezar" : "Completar"}
          </Button>
          {canCancel && (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => review("CANCELLED")}>
              Cancelar
            </Button>
          )}
        </div>
      )}
      {prompt && siteOptions && (
        <SitePrompt workOrderId={workOrderId} owner={owner} start={prompt === "IN_PROGRESS"}
          options={siteOptions} onClose={() => setPrompt(null)} onConfirm={check => {
            setPrompt(null);
            void change(prompt, check);
          }} />
      )}
      <dialog ref={dialog} aria-labelledby="review-title"
        className="m-auto w-[min(92vw,26rem)] rounded-card bg-surface p-5 text-ink backdrop:bg-brand/60">
        <h2 id="review-title" className="font-display text-2xl font-semibold">
          {closing ? "¿Completar el parte?" : "¿Cancelar el parte?"}
        </h2>
        <p className="my-4 text-sm text-ink-soft">
          {unfinished
            ? "Hay cambios sin guardar o en proceso. Vuelve al parte para revisarlos antes de cerrar."
            : "Una vez cerrado no podrás modificar los campos, los materiales ni las firmas."}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => {
            dialog.current?.close();
            unfinished?.scrollIntoView({ block: "center" });
          }}>Volver</Button>
          {!unfinished && (
            <Button type="button" variant={closing ? "primary" : "danger"}
              onClick={() => {
                dialog.current?.close();
                void change(target);
              }}>
              {closing ? "Sí, completar" : "Sí, cancelar"}
            </Button>
          )}
        </div>
      </dialog>
    </div>
  );
}
