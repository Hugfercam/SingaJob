import { currentOwner, enqueue, listQueue, newOperationId, type QueuedOperation } from "./outbox";
import { deliver, group, pendingStatus, serialized } from "./sync";

export type SubmitResult =
  | { status: "saved" }
  | { status: "queued" }
  | { status: "rejected"; error: string; errors?: Record<string, string> };

type SubmitInput = Pick<QueuedOperation, "url" | "label"> &
  Partial<Pick<QueuedOperation, "method" | "body">>;

export async function submit(input: SubmitInput): Promise<SubmitResult> {
  try {
    const owner = currentOwner();
    return await serialized<SubmitResult>(async () => {
      const items = (await listQueue()).filter(op => !op.archived && (!op.owner || op.owner === owner));
      const related = items.filter(op => group(op.url) === group(input.url));
      const op: QueuedOperation = {
        ...input, owner, id: newOperationId(), method: input.method ?? "POST",
        body: input.body ?? null,
        createdAt: Math.max(Date.now(), (items.at(-1)?.createdAt ?? 0) + 1),
      };
      if (related.some(item => {
        const status = pendingStatus(item);
        return status === "CANCELLED" || status === "COMPLETED" ||
          (status && status === pendingStatus(op)) || input.url === "/api/jornada" ||
          (item.method === "DELETE" && item.url === op.url);
      })) {
        return { status: "rejected", error: "Hay un cambio pendiente. Revisa la sincronización antes de continuar." };
      }

      if (navigator.onLine && !related.length && !items.some(item => item.issue?.status === 401)) {
        const result = await deliver(op);
        if (result.kind === "confirmed") return { status: "saved" };
        if (result.kind === "review") {
          // Una validación inmediata se corrige en el formulario todavía abierto.
          if ([400, 413, 415, 422].includes(result.status)) {
            return { status: "rejected", error: result.message, errors: result.errors };
          }
          op.issue = { status: result.status, message: result.message };
        }
      }
      await enqueue(op);
      return { status: "queued" };
    });
  } catch {
    return { status: "rejected", error: "No se pudo confirmar ni guardar el cambio en este dispositivo. Revisa el almacenamiento antes de salir." };
  }
}
