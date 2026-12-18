import { parseCheck } from "@/lib/work-orders/site-check";
import type { QueuedBody } from "./outbox";

// También filtra reintentos de versiones que adjuntaban la posición del móvil.
export function safeBody(url: string, body: QueuedBody | null): QueuedBody | null {
  if (!/^\/api\/partes\/[^/]+\/estado\/?(?:\?|$)/.test(url) || body?.kind !== "json") return body;
  const status = (body.data as { status?: unknown } | null)?.status;
  const check = (status === "IN_PROGRESS" || status === "COMPLETED")
    ? parseCheck((body.data as { check?: unknown }).check) : null;
  return { kind: "json", data: { status: typeof status === "string" ? status : "", ...(check && { check }) } };
}

/** Convierte el cuerpo guardado en la cola al que espera `fetch`. */
export function buildBody(body: QueuedBody | null): BodyInit | undefined {
  if (!body) {
    return undefined;
  }

  if (body.kind === "json") {
    return JSON.stringify(body.data);
  }

  const formData = new FormData();

  for (const entry of body.entries) {
    formData.append(entry.name, entry.value);
  }

  return formData;
}

export function contentTypeFor(body: QueuedBody | null): string | undefined {
  return body?.kind === "json" ? "application/json" : undefined;
}
