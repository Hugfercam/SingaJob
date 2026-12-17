"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { newOperationId } from "@/lib/offline/outbox";
import { submit } from "@/lib/offline/submit";

const MAX_SIDE = 1600;
const QUALITY = 0.75;

/**
 * Reduce la foto antes de enviarla: una imagen de móvil sin comprimir son varios
 * megas y, sin cobertura, encolarla sería lento y caro.
 */
async function compress(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const context = canvas.getContext("2d");

    if (!context) {
      return file;
    }

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    if (typeof bitmap.close === "function") {
      bitmap.close();
    }

    return await new Promise<Blob>((resolve) => {
      canvas.toBlob(
        (blob) => resolve(blob ?? file),
        "image/jpeg",
        QUALITY,
      );
    });
  } catch {
    // Si el navegador no puede decodificar la imagen, se envía tal cual.
    return file;
  }
}

export function PhotoUpload({
  workOrderId,
  disabled,
}: {
  workOrderId: string;
  disabled: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<
    { status: "idle" | "working" } | { status: "queued" } | { status: "error"; error: string }
  >({ status: "idle" });

  async function handleFile(file: File) {
    setState({ status: "working" });

    const compressed = await compress(file);
    const operationId = newOperationId();

    const result = await submit({
      url: `/api/partes/${workOrderId}/adjuntos`,
      body: {
        kind: "form",
        entries: [
          {
            name: "file",
            value: new File([compressed], "foto.jpg", { type: "image/jpeg" }),
          },
          { name: "kind", value: "PHOTO" },
          { name: "operationId", value: operationId },
        ],
      },
      label: "foto",
    });

    if (result.status === "rejected") {
      setState({ status: "error", error: result.error });
      return;
    }

    setState(
      result.status === "queued" ? { status: "queued" } : { status: "idle" },
    );

    if (result.status === "saved") {
      router.refresh();
    }
  }

  if (disabled) {
    return null;
  }

  return (
    <div data-part-pending={state.status === "working"} className="flex flex-col gap-2">
      {state.status === "error" ? (
        <p
          role="alert"
          className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      {state.status === "queued" ? (
        <p className="rounded-lg bg-warn/10 px-3 py-2 text-sm text-warn">
          Foto guardada en el dispositivo. Se enviará al recuperar la conexión.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        {["Hacer foto", "Galería"].map((label, index) => (
          <label key={label} className="tap flex cursor-pointer items-center justify-center rounded-control border border-brand bg-surface px-2 py-3 text-sm font-semibold text-brand first:bg-brand first:text-paper focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand has-disabled:opacity-50">
            {label}
            <input
              type="file"
              accept="image/*"
              capture={index === 0 ? "environment" : undefined}
              disabled={state.status === "working"}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void handleFile(file);
              }}
              className="sr-only"
            />
          </label>
        ))}
      </div>

      {state.status === "working" ? (
        <p className="text-sm text-ink-soft">Preparando la foto…</p>
      ) : null}
    </div>
  );
}
