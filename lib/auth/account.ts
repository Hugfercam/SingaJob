import type { Prisma } from "@/lib/generated/prisma/client";

// La sesión y la recuperación comparten el bloqueo de la fila de usuario
// con la suspensión. La versión descarta una autenticación iniciada antes del cambio.
export async function lockActiveAccount(tx: Prisma.TransactionClient, id: string, version: number) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM users WHERE id = ${id} AND active AND "accessVersion" = ${version}::int FOR UPDATE
  `;
  return rows.length === 1;
}

// Al eliminar una sesión se retira también su suscripción push (FK en cascada).
export async function revokeAccess(tx: Prisma.TransactionClient, userId: string) {
  await tx.passwordReset.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });
  await tx.session.deleteMany({ where: { userId } });
}
