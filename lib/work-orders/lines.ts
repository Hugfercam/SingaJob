import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { lockWorkOrder, workOrderScope, type OrderActor, type WorkOrderViewer } from "./access";
import type { LineKind } from "@/lib/generated/prisma/client";

import {
  lineTotalCents,
  parseCents,
  parseQuantity,
  sumCents,
} from "./money";

const MAX_DESCRIPTION = 120;

export type LineResult =
  | { ok: true; id?: string }
  | { ok: false; error: string };

export type LineRow = {
  id: string;
  kind: LineKind;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
};

/** Líneas de un parte, con su total ya calculado. */
export async function listLines(
  companyId: string,
  workOrderId: string,
  viewer: WorkOrderViewer,
): Promise<LineRow[]> {
  const rows = await getPrisma().workOrderLine.findMany({
    where: { ...tenantScope(companyId), workOrderId, workOrder: workOrderScope(companyId, viewer) },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      kind: true,
      description: true,
      quantity: true,
      unitPriceCents: true,
    },
  });

  return rows.map((row) => ({
    ...row,
    totalCents: lineTotalCents(row.quantity, row.unitPriceCents),
  }));
}

export function linesTotalCents(lines: { totalCents: number }[]): number {
  return sumCents(lines.map((line) => line.totalCents));
}

/**
 * Añade una línea.
 *
 * Se rechaza si el parte está cerrado: un albarán ya enviado no puede cambiar
 * de importe. `operationId` evita duplicados cuando la cola reintenta.
 */
export async function addLine({
  actor,
  workOrderId,
  kind,
  description,
  quantity,
  unitPrice,
  operationId,
}: {
  actor: OrderActor;
  workOrderId: string;
  kind: LineKind;
  description: string;
  quantity: string;
  unitPrice: string;
  operationId?: string | null;
}): Promise<LineResult> {
  const cleanDescription = description.trim();

  if (cleanDescription.length === 0) {
    return { ok: false, error: "Escribe qué es el material o el trabajo." };
  }

  if (cleanDescription.length > MAX_DESCRIPTION) {
    return { ok: false, error: `Máximo ${MAX_DESCRIPTION} caracteres.` };
  }

  const parsedQuantity = parseQuantity(quantity);

  if (parsedQuantity === null) {
    return { ok: false, error: "La cantidad no es válida." };
  }

  const unitPriceCents = parseCents(unitPrice);

  if (unitPriceCents === null) {
    return { ok: false, error: "El precio no es válido. Ejemplo: 12,50" };
  }

  return getPrisma().$transaction(async tx => {
    const order = await lockWorkOrder(tx, actor, workOrderId);
    if (!order) return { ok: false, error: "Parte no disponible." };
    if (order.status === "COMPLETED" || order.status === "CANCELLED") {
      return { ok: false, error: "Este parte ya está cerrado." };
    }
    const key = { companyId: actor.companyId, workOrderId, createdById: actor.userId };
    if (operationId) {
      const repeated = await tx.workOrderLine.findFirst({
        where: { ...key, clientOperationId: operationId },
        select: { id: true },
      });
      if (repeated) return { ok: true, id: repeated.id };
    }

    const [created] = await tx.workOrderLine.createManyAndReturn({
      skipDuplicates: true,
      data: {
        ...key, kind, description: cleanDescription, quantity: parsedQuantity,
        unitPriceCents, clientOperationId: operationId ?? null,
      },
      select: { id: true },
    });
    if (!created) return { ok: false, error: "No se puede repetir esta operación." };
    return { ok: true, id: created.id };
  });
}

export async function removeLine({ actor, workOrderId, lineId }: {
  actor: OrderActor;
  workOrderId: string;
  lineId: string;
}): Promise<LineResult> {
  return getPrisma().$transaction(async tx => {
    const order = await lockWorkOrder(tx, actor, workOrderId);
    if (!order) return { ok: false, error: "Parte no disponible." };
    if (order.status === "COMPLETED" || order.status === "CANCELLED") {
      return { ok: false, error: "Este parte ya está cerrado." };
    }
    await tx.workOrderLine.deleteMany({
      where: { ...tenantScope(actor.companyId), workOrderId, id: lineId },
    });
    return { ok: true };
  });
}
