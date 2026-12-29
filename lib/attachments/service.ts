import {
  ACCEPTED_IMAGE_TYPES,
  MAX_ATTACHMENT_BYTES,
  isAttachmentKind,
  isSignatureKind,
} from "@/lib/domain/attachments";
import { tenantScope } from "@/lib/domain/tenant";
import { Role } from "@/lib/generated/prisma/client";
import { getPrisma } from "@/lib/db";

import {
  buildStorageKey,
  deleteAttachmentFile,
  extensionForMime,
  writeAttachmentFile,
} from "./storage";
import { lockWorkOrder, workOrderScope } from "@/lib/work-orders/access";
import type { Actor, ServiceResult } from "@/lib/work-orders/service";

export type NewAttachmentInput = {
  kind: string;
  fileName: string;
  mimeType: string;
  bytes: Buffer;
  operationId: string;
};

/**
 * Guarda una foto o una firma.
 *
 * Es idempotente por `operationId`: si la cola offline reintenta una subida que
 * ya se aplicó, no se duplica nada (la clave de almacenamiento coincide).
 */
export async function addAttachment(
  actor: Actor,
  workOrderId: string,
  input: NewAttachmentInput,
): Promise<ServiceResult<{ id: string }>> {
  if (!isAttachmentKind(input.kind)) {
    return { ok: false, status: 400, error: "Tipo de adjunto no válido." };
  }

  const extension = extensionForMime(input.mimeType);

  if (!extension || !(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(input.mimeType)) {
    return {
      ok: false,
      status: 415,
      error: "Solo se admiten imágenes JPEG, PNG o WebP.",
    };
  }

  if (input.bytes.length === 0) {
    return { ok: false, status: 400, error: "El archivo está vacío." };
  }

  if (input.bytes.length > MAX_ATTACHMENT_BYTES) {
    return { ok: false, status: 413, error: "La imagen es demasiado grande." };
  }

  const kind = input.kind;
  try {
    return await getPrisma().$transaction(async tx => {
      const order = await lockWorkOrder(tx, actor, workOrderId);
      if (!order) return { ok: false, status: 404, error: "Parte no disponible." };
      if (order.status === "COMPLETED" || order.status === "CANCELLED") {
        return { ok: false, status: 409, error: "Este parte ya está cerrado." };
      }

      const storageKey = buildStorageKey(actor.companyId, workOrderId, input.operationId, extension);
      const key = { companyId: actor.companyId, workOrderId, storageKey };
      const existing = await tx.attachment.findFirst({
        where: key, select: { id: true, createdById: true, kind: true },
      });
      if (existing) {
        if (existing.createdById !== actor.userId || existing.kind !== kind) {
          return { ok: false, status: 409, error: "No se puede repetir esta operación." };
        }
        return { ok: true, value: { id: existing.id } };
      }

      await writeAttachmentFile(tx, storageKey, input.bytes);
      const created = await tx.attachment.create({
        data: {
          ...key, kind, fileName: input.fileName.slice(0, 160) || `adjunto.${extension}`,
          mimeType: input.mimeType, sizeBytes: input.bytes.length, createdById: actor.userId,
        },
        select: { id: true },
      });
      return { ok: true, value: created };
    });
  } catch {
    return { ok: false, status: 500, error: "No se pudo guardar el archivo." };
  }
}

/** Las firmas no se borran. Las fotos requieren acceso vigente al parte. */
export async function deleteAttachment(
  actor: Actor,
  workOrderId: string,
  attachmentId: string,
): Promise<ServiceResult> {
  return getPrisma().$transaction(async tx => {
    const order = await lockWorkOrder(tx, actor, workOrderId);
    if (!order) return { ok: false, status: 404, error: "Parte no disponible." };
    if (order.status === "COMPLETED" || order.status === "CANCELLED") {
      return { ok: false, status: 409, error: "Este parte ya está cerrado." };
    }
    const where = { id: attachmentId, workOrderId, ...tenantScope(actor.companyId) };
    const attachment = await tx.attachment.findFirst({
      where, select: { kind: true, createdById: true, storageKey: true },
    });
    if (!attachment) return { ok: false, status: 404, error: "Ese adjunto no existe." };
    if (isSignatureKind(attachment.kind)) {
      return { ok: false, status: 409, error: "Las firmas no se pueden borrar." };
    }
    if (actor.role === Role.TECHNICIAN && attachment.createdById !== actor.userId) {
      return { ok: false, status: 403, error: "No puedes borrar esta foto." };
    }
    await tx.attachment.deleteMany({ where });
    await deleteAttachmentFile(tx, attachment.storageKey);
    return { ok: true, value: undefined };
  });
}

export type AttachmentSummary = {
  id: string;
  kind: "PHOTO" | "SIGNATURE_CLIENT" | "SIGNATURE_TECHNICIAN";
  fileName: string;
  createdAt: Date;
};

export async function listAttachments(
  actor: Actor,
  workOrderId: string,
): Promise<AttachmentSummary[]> {
  return getPrisma().attachment.findMany({
    where: { workOrderId, ...tenantScope(actor.companyId), workOrder: workOrderScope(actor.companyId, actor) },
    orderBy: { createdAt: "asc" },
    select: { id: true, kind: true, fileName: true, createdAt: true },
  });
}

/** Devuelve el adjunto solo si el actor tiene acceso al parte. */
export async function getAttachmentForActor(
  actor: Actor,
  attachmentId: string,
) {
  return getPrisma().attachment.findFirst({
    where: { id: attachmentId, ...tenantScope(actor.companyId), workOrder: workOrderScope(actor.companyId, actor) },
    select: {
      id: true,
      fileName: true,
      mimeType: true,
      storageKey: true,
    },
  });
}
