import type { Prisma, Role } from "@/lib/generated/prisma/client";
import { tenantScope } from "@/lib/domain/tenant";
import { isOfficeRole } from "@/lib/domain/roles";

export type WorkOrderViewer = { role: Role; userId: string };
export type OrderActor = WorkOrderViewer & { companyId: string };

export function viewerFilter(viewer: WorkOrderViewer) {
  if (!viewer.userId?.trim()) throw new Error("Falta la identidad de la sesión.");
  if (viewer.role === "TECHNICIAN") return { assignedToId: viewer.userId };
  if (isOfficeRole(viewer.role)) return {};
  throw new Error("Perfil sin acceso a partes.");
}

export function workOrderScope(companyId: string, viewer: WorkOrderViewer) {
  const scope = tenantScope(companyId);
  return {
    ...scope, ...viewerFilter(viewer), client: scope,
    AND: [
      { OR: [{ projectId: null }, { project: { ...scope, client: scope } }] },
      { OR: [{ templateId: null }, { template: scope }] },
      { OR: [{ assignedToId: null }, { assignedTo: scope }] },
      { OR: [{ createdById: null }, { createdBy: scope }] },
    ],
  } satisfies Prisma.WorkOrderWhereInput;
}

// La asignación y el estado deben seguir vigentes al escribir un registro hijo.
// Mantener el bloqueo hasta confirmar la transacción evita cambios intermedios.
export async function lockWorkOrder(tx: Prisma.TransactionClient, actor: OrderActor, id: string) {
  const scope = workOrderScope(actor.companyId, actor);
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM work_orders
    WHERE id = ${id} AND "companyId" = ${scope.companyId}
      AND (${actor.role !== "TECHNICIAN"} OR "assignedToId" = ${actor.userId})
    FOR UPDATE
  `;
  if (!rows.length) return null;
  return tx.workOrder.findFirst({ where: { ...scope, id }, select: { id: true, status: true } });
}
