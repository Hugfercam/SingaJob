"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guards";
import { revokeAccess } from "@/lib/auth/account";
import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { readField } from "@/lib/forms";
import { Role } from "@/lib/generated/prisma/client";

export async function listTeamAccess() {
  const { company, user } = await requireRole(Role.ADMIN);
  const scope = tenantScope(company.id);
  return getPrisma().user.findMany({
    where: { ...scope, id: { not: user.id } },
    orderBy: [{ active: "desc" }, { name: "asc" }],
    select: {
      id: true, name: true, email: true, role: true, active: true, accessVersion: true,
      assignedWorkOrders: {
        where: { ...scope, status: { in: ["PENDING", "IN_PROGRESS"] } },
        select: { id: true, title: true },
      },
      _count: { select: { timeEntries: { where: { ...scope, endedAt: null } } } },
    },
  });
}

export async function changeAccess(form: FormData) {
  const { company, user, sessionId } = await requireRole(Role.ADMIN);
  const scope = tenantScope(company.id);
  const id = readField(form, "id");
  const op = readField(form, "operation");
  const version = readField(form, "version");
  if (!id || id === user.id || !/^(0|[1-9]\d{0,9})$/.test(version) || Number(version) >= 2147483647 ||
    !["suspend", "restore", "revoke"].includes(op) || readField(form, "confirm") !== "yes") {
    return { error: "Selecciona otra persona y confirma la operación." };
  }
  try {
    const changed = await getPrisma().$transaction(async tx => {
      // Orden estable incluso si dos administradores actúan simultáneamente.
      await tx.$queryRaw`SELECT id FROM users WHERE "companyId" = ${company.id}
        AND id IN (${user.id}, ${id}) ORDER BY id FOR UPDATE`;
      const actor = await tx.user.findFirst({
        where: { ...scope, id: user.id, role: Role.ADMIN, active: true,
          sessions: { some: { id: sessionId, expiresAt: { gt: new Date() } } } },
        select: { id: true },
      });
      if (!actor) return false;
      const updated = await tx.user.updateMany({
        where: { ...scope, id, active: op !== "restore", accessVersion: Number(version) },
        data: { active: op !== "suspend", accessVersion: { increment: 1 } },
      });
      if (!updated.count) return false;
      await revokeAccess(tx, id);
      return true;
    });
    if (!changed) return { error: "El acceso ha cambiado. Recarga la página y comprueba la cuenta." };
  } catch {
    return { error: "No se pudo confirmar el cambio. Recarga la página antes de repetirlo." };
  }
  revalidatePath("/equipo");
  revalidatePath("/panel");
  return { message: op === "restore" ? "Acceso reactivado. Debe volver a entrar." :
    op === "suspend" ? "Acceso suspendido y sesiones cerradas." : "Sesiones cerradas. Puede volver a entrar." };
}
