"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/db";
import { parseTags } from "@/lib/domain/tags";
import { tenantScope } from "@/lib/domain/tenant";
import { readField } from "@/lib/forms";
import { Role } from "@/lib/generated/prisma/client";

/**
 * Asigna un parte a un técnico (o lo deja sin asignar si llega vacío).
 *
 * Solo oficina: repartir trabajo es una decisión de gestión, no del técnico.
 */
export async function assignWorkOrder(formData: FormData): Promise<void> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const workOrderId = readField(formData, "workOrderId");
  const userId = readField(formData, "userId");

  if (!workOrderId) {
    return;
  }

  const prisma = getPrisma();

  const workOrder = await prisma.workOrder.findFirst({
    where: { id: workOrderId, ...tenantScope(auth.company.id) },
    select: { id: true, status: true },
  });

  if (!workOrder) {
    return;
  }

  // Si se elige técnico, tiene que ser de la empresa y estar activo.
  if (userId) {
    const user = await prisma.user.findFirst({
      where: { id: userId, ...tenantScope(auth.company.id), active: true },
      select: { id: true },
    });

    if (!user) {
      return;
    }
  }

  await prisma.workOrder.update({
    where: { id: workOrder.id },
    data: { assignedToId: userId || null },
  });

  revalidatePath("/equipo");
  revalidatePath("/equipo/[id]", "page");
  revalidatePath("/partes");
  revalidatePath(`/partes/${workOrder.id}`);
}

/**
 * Teléfono y especialidades del empleado.
 *
 * El teléfono es lo que permite que el jefe le escriba por WhatsApp desde la
 * propia tarjeta del equipo.
 */
export async function updateUserContact(formData: FormData): Promise<void> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const userId = readField(formData, "userId");
  const phone = readField(formData, "phone").trim();
  const skills = parseTags(readField(formData, "skills"));

  if (!userId) {
    return;
  }

  if (phone.length > 40) {
    return;
  }

  await getPrisma().user.updateMany({
    where: { id: userId, ...tenantScope(auth.company.id) },
    data: { skills, phone: phone.length > 0 ? phone : null },
  });

  revalidatePath("/equipo");
  revalidatePath(`/equipo/${userId}`);
}
