"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { controlClass } from "@/components/ui/primitives";
import { newOperationId, queueSize } from "@/lib/offline/outbox";
import { submit } from "@/lib/offline/submit";
import { ClockIcon } from "@/components/ui/icons";

type Location = { latitude: number; longitude: number };

/** No bloquea: si no se concede el permiso, se ficha sin ubicación. */
function getLocation(): Promise<Location | undefined> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(undefined);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      () => resolve(undefined),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 },
    );
  });
}

export function ClockPanel({
  openEntry,
  workOrders,
}: {
  openEntry: { startLabel: string; title: string | null; elapsedMs: number } | null;
  workOrders: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const refresh = () => startTransition(() => router.refresh());
  const [state, setState] = useState<
    | { status: "idle" }
    | { status: "working" }
    | { status: "queued" }
    | { status: "error"; message: string }
  >({ status: "idle" });
  const [workOrderId, setWorkOrderId] = useState("");

  async function checkPending() {
    if (await queueSize() === 0) setState({ status: "idle" });
    refresh();
  }

  async function clock(action: "in" | "out") {
    setState({ status: "working" });

    try {
      await save(action);
    } catch {
      setState({ status: "error", message: "No se pudo confirmar el fichaje. Comprueba tu conexión y actualiza la página." });
    }
  }

  async function save(action: "in" | "out") {
    const location = await getLocation();

    const result = await submit({
      url: "/api/jornada",
      body: {
        kind: "json",
        data: {
          action,
          location,
          operationId: newOperationId(),
          ...(action === "in" && workOrderId ? { workOrderId } : {}),
        },
      },
      label: action === "in" ? "fichaje de entrada" : "fichaje de salida",
    });

    if (result.status === "rejected") {
      setState({ status: "error", message: result.error });
      return;
    }

    if (result.status === "queued") {
      setState({ status: "queued" });
      return;
    }

    setState({ status: "idle" });
    refresh();
  }

  const queued = state.status === "queued";
  const busy = state.status === "working" || refreshing;

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-card bg-brand p-panel text-paper shadow-card @xl:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-medium"><ClockIcon /> Mi jornada</h2>
        <span className="inline-flex items-center gap-2 rounded-full bg-paper/10 px-3 py-1 text-xs font-medium">
          <span className={`size-2 rounded-full ${openEntry && !queued ? "bg-accent-light" : "bg-paper"}`} />
          {queued ? "Pendiente de envío" : openEntry ? "En curso" : "Sin fichar"}
        </span>
      </div>

      {queued ? (
        <p role="status" className="rounded-control bg-paper/10 p-3 text-sm">
          {openEntry ? "Salida guardada" : "Entrada guardada"} en este dispositivo.
          Se enviará al recuperar la conexión.
        </p>
      ) : openEntry ? (
        <div className="my-auto">
          <Elapsed initialMs={openEntry.elapsedMs} />
          <p className="mt-1 text-sm">Entrada · {openEntry.startLabel}</p>
          <p className="mt-1 text-sm text-accent-light">{openEntry.title ?? "Sin parte asociado"}</p>
        </div>
      ) : (
        <>
          <p className="font-display text-3xl leading-tight font-semibold">Empezar jornada</p>
          {workOrders.length > 0 && (
            <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
              Parte de trabajo (opcional)
              <select
                value={workOrderId}
                disabled={busy}
                onChange={(event) => setWorkOrderId(event.target.value)}
                className={controlClass + " min-w-0"}
              >
                <option value="">Sin parte asociado</option>
                {workOrders.map((workOrder) => (
                  <option key={workOrder.id} value={workOrder.id}>{workOrder.title}</option>
                ))}
              </select>
            </label>
          )}
        </>
      )}

      {state.status === "error" && (
        <p role="alert" className="rounded-control bg-surface px-3 py-2 text-sm text-danger">{state.message}</p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => queued ? void checkPending() : void clock(openEntry ? "out" : "in")}
        className="tap mt-auto min-h-14 w-full rounded-control bg-accent-light px-4 py-3 text-lg font-bold text-brand transition-colors hover:bg-paper disabled:opacity-70"
      >
        {busy ? "Un momento…" : queued ? "Actualizar estado" : openEntry ? "Fichar salida" : "Fichar entrada"}
      </button>
      <p className="text-xs leading-relaxed text-paper/90">
        Solo registramos la ubicación al fichar y con tu permiso.
      </p>
    </section>
  );
}

function Elapsed({ initialMs }: { initialMs: number }) {
  const [elapsed, setElapsed] = useState(initialMs);
  useEffect(() => {
    const start = Date.now() - initialMs;
    const timer = window.setInterval(() => setElapsed(Math.max(0, Date.now() - start)), 1000);
    return () => window.clearInterval(timer);
  }, [initialMs]);

  const seconds = Math.floor(elapsed / 1000);
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return (
    <p role="timer" aria-label="Tiempo desde la entrada" className="tabular text-4xl font-semibold tracking-tight @xl:text-5xl">
      {parts.map((n) => String(n).padStart(2, "0")).join(":")}
    </p>
  );
}

export function RefreshTime({ time }: { time: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
      className="tap inline-flex flex-wrap items-center gap-2 text-xs text-ink-soft"
    >
      Actualizado a las {time}
      <span className="font-medium text-brand underline underline-offset-4">
        {pending ? "Actualizando…" : "Actualizar"}
      </span>
    </button>
  );
}
