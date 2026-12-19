"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { readField } from "@/lib/forms";
import { Role } from "@/lib/generated/prisma/client";
import { followUpDate } from "./domain";

export async function scheduleFollowUp(form: FormData) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const scope = tenantScope(company.id);
  const id = readField(form, "clientId");
  const updatedAt = new Date(readField(form, "updatedAt"));
  const kind = readField(form, "kind");
  const date = followUpDate(readField(form, "date"));
  const ownerId = readField(form, "ownerId") || null;
  if (!id || !date || !Number.isFinite(updatedAt.getTime()) || (kind !== "" && kind !== "CALL" && kind !== "VISIT")) {
    return { error: "Revisa el cliente, la fecha y el tipo de seguimiento." };
  }
  const db = getPrisma();
  if (ownerId && !await db.user.findFirst({
    where: { ...scope, id: ownerId, active: true }, select: { id: true },
  })) return { error: "El responsable ya no está disponible." };

  const result = await db.client.updateMany({
    where: { ...scope, id, updatedAt },
    data: { nextFollowUpAt: date, followUpKind: kind || null, ownerId },
  });
  if (!result.count) return { error: "La ficha ha cambiado o ya no está disponible. Actualiza la agenda antes de guardar." };
  for (const path of ["/clientes", "/clientes/comercial", "/clientes/comercial/agenda", "/clientes/" + id]) revalidatePath(path);
  return { ok: true };
}
