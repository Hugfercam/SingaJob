"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button, Card, controlClass } from "@/components/ui/primitives";
import { newOperationId } from "@/lib/offline/outbox";
import { submit } from "@/lib/offline/submit";
import { formatClock, formatDuration } from "@/lib/time-tracking/format";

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
  openEntry: { startedAt: string; elapsedMs: number } | null;
  workOrders: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [state, setState] = useState<
    | { status: "idle" }
    | { status: "working" }
    | { status: "queued" }
    | { status: "error"; message: string }
  >({ status: "idle" });
  const [workOrderId, setWorkOrderId] = useState("");

  async function clock(action: "in" | "out") {
    setState({ status: "working" });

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
    router.refresh();
  }

  const busy = state.status === "working";

  return (
    <Card className="flex flex-col gap-3 px-4 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-ink-soft">
          {openEntry ? "Jornada abierta desde" : "Sin jornada abierta"}
        </p>
        {openEntry ? (
          <p className="tabular text-lg font-semibold text-brand">
            {formatClock(new Date(openEntry.startedAt))}
            <span className="ml-2 text-sm font-normal text-ink-soft">
              {formatDuration(openEntry.elapsedMs)}
            </span>
          </p>
        ) : null}
      </div>

      {!openEntry && workOrders.length > 0 ? (
        <label className="flex flex-col gap-1 text-sm font-medium text-ink">
          ¿En qué obra?
          <select
            value={workOrderId}
            onChange={(event) => setWorkOrderId(event.target.value)}
            className={controlClass}
          >
            <option value="">Sin obra concreta</option>
            {workOrders.map((workOrder) => (
              <option key={workOrder.id} value={workOrder.id}>
                {workOrder.title}
              </option>
            ))}
          </select>
        </label>
      ) : null}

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
          Fichaje guardado en el dispositivo. Se enviará al recuperar la conexión.
        </p>
      ) : null}

      <Button
        type="button"
        size="lg"
        variant={openEntry ? "secondary" : "primary"}
        disabled={busy}
        onClick={() => void clock(openEntry ? "out" : "in")}
        className="w-full"
      >
        {busy
          ? "Un momento…"
          : openEntry
            ? "Fichar salida"
            : "Fichar entrada"}
      </Button>

      <p className="text-xs text-ink-soft">
        Se guarda la hora y, si das permiso, dónde estás. No se registra la
        ubicación en ningún otro momento.
      </p>
    </Card>
  );
}
