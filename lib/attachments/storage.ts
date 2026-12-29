import { getPrisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";

/**
 * Almacenamiento de adjuntos en la base de datos.
 *
 * Es el único sitio que conoce dónde viven las fotos y las firmas: pasar a
 * Cloudflare R2 es reimplementar estas tres funciones, no tocar la aplicación.
 *
 * Se guardan en Postgres (columna `bytea`) porque en plataformas sin disco
 * persistente —Vercel— los archivos del sistema se pierden en cada despliegue.
 * El límite de tamaño por adjunto lo pone `service.ts`, y las fotos se comprimen
 * antes de subirlas.
 */

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function extensionForMime(mimeType: string): string | null {
  return EXTENSION_BY_MIME[mimeType] ?? null;
}

/**
 * Clave estable a partir del identificador de operación que genera el cliente.
 * Sirve de idempotencia: si llega dos veces la misma foto, la clave coincide.
 */
export function buildStorageKey(
  companyId: string,
  workOrderId: string,
  operationId: string,
  extension: string,
): string {
  const safe = operationId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 48);

  return `${companyId}/${workOrderId}/${safe}.${extension}`;
}

export async function writeAttachmentFile(
  tx: Prisma.TransactionClient,
  storageKey: string,
  bytes: Buffer,
): Promise<void> {
  // `upsert` y no `create`: reintentar la misma operación no debe romper.
  // `Uint8Array.from` copia a un búfer propio, que es el tipo exacto que espera
  // Prisma para una columna `Bytes`.
  await tx.attachmentFile.upsert({
    where: { key: storageKey },
    update: {},
    create: { key: storageKey, bytes: Uint8Array.from(bytes) },
  });
}

export async function readAttachmentFile(storageKey: string): Promise<Buffer> {
  const row = await getPrisma().attachmentFile.findUnique({
    where: { key: storageKey },
    select: { bytes: true },
  });

  if (!row) {
    throw new Error("Adjunto no encontrado");
  }

  return Buffer.from(row.bytes);
}

export async function deleteAttachmentFile(tx: Prisma.TransactionClient, storageKey: string): Promise<void> {
  // `deleteMany` no falla si ya no está: el registro se borra igual.
  await tx.attachmentFile.deleteMany({ where: { key: storageKey } });
}
