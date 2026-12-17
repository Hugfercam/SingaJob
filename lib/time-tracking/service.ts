import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { Role } from "@/lib/generated/prisma/client";

import { overlappingEntries } from "./period";

export type Location = { latitude: number; longitude: number } | undefined;

export type ClockResult =
  | { ok: true }
  | { ok: false; code: "already_open" | "not_open" | "bad_work_order" | "duplicate"; error: string };

/** Jornada abierta del usuario, si la hay. */
export async function getOpenEntry(companyId: string, userId: string) {
  return getPrisma().timeEntry.findFirst({
    where: { ...tenantScope(companyId), userId, endedAt: null },
    orderBy: { startedAt: "desc" },
    select: { id: true, startedAt: true, workOrderId: true },
  });
}

/**
 * Ficha la entrada.
 *
 * Solo puede haber una jornada abierta por persona: si ya la hay se devuelve el
 * error en lugar de crear otra, y el cliente lo muestra tal cual.
 */
export async function clockIn({
  companyId,
  userId,
  workOrderId,
  location,
  operationId,
}: {
  companyId: string;
  userId: string;
  workOrderId?: string | null;
  location: Location;
  operationId?: string | null;
}): Promise<ClockResult> {
  const prisma = getPrisma();

  if (operationId) {
    const repeated = await prisma.timeEntry.findFirst({
      where: { ...tenantScope(companyId), clientOperationId: operationId },
      select: { id: true },
    });

    if (repeated) {
      return { ok: false, code: "duplicate", error: "Ese fichaje ya estaba registrado." };
    }
  }

  if (workOrderId) {
    const workOrder = await prisma.workOrder.findFirst({
      where: { id: workOrderId, ...tenantScope(companyId) },
      select: { id: true },
    });

    if (!workOrder) {
      return { ok: false, code: "bad_work_order", error: "Esa obra no existe en tu empresa." };
    }
  }

  const open = await getOpenEntry(companyId, userId);

  if (open) {
    return {
      ok: false,
      code: "already_open",
      error: "Ya tienes una jornada abierta. Ficha la salida antes de empezar otra.",
    };
  }

  await prisma.timeEntry.create({
    data: {
      companyId,
      userId,
      workOrderId: workOrderId ?? null,
      startLatitude: location?.latitude ?? null,
      startLongitude: location?.longitude ?? null,
      clientOperationId: operationId ?? null,
    },
  });

  return { ok: true };
}

/** Ficha la salida de la jornada abierta. */
export async function clockOut({
  companyId,
  userId,
  location,
  operationId,
}: {
  companyId: string;
  userId: string;
  location: Location;
  operationId?: string | null;
}): Promise<ClockResult> {
  const prisma = getPrisma();

  if (operationId) {
    const repeated = await prisma.timeEntry.findFirst({
      where: { ...tenantScope(companyId), clientOperationId: operationId },
      select: { id: true },
    });

    if (repeated) {
      return { ok: false, code: "duplicate", error: "Esa salida ya estaba registrada." };
    }
  }

  const open = await getOpenEntry(companyId, userId);

  if (!open) {
    return { ok: false, code: "not_open", error: "No hay ninguna jornada abierta." };
  }

  await prisma.timeEntry.update({
    where: { id: open.id },
    data: {
      endedAt: new Date(),
      endLatitude: location?.latitude ?? null,
      endLongitude: location?.longitude ?? null,
      clientOperationId: operationId ?? null,
    },
  });

  return { ok: true };
}

export type TimeEntryRow = {
  id: string;
  userName: string;
  userId: string;
  userActive: boolean;
  workOrderTitle: string | null;
  startedAt: Date;
  endedAt: Date | null;
};

/** Jornadas de hoy. Un técnico ve las suyas; oficina ve las de toda la empresa. */
export async function listTodayEntries(
  companyId: string,
  viewer: { role: Role; userId: string },
): Promise<TimeEntryRow[]> {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return listPeriodEntries(companyId, viewer, start, now);
}

export async function listPeriodEntries(
  companyId: string,
  viewer: { role: Role; userId: string },
  start: Date,
  now: Date,
): Promise<TimeEntryRow[]> {
  const rows = await getPrisma().timeEntry.findMany({
    where: {
      ...tenantScope(companyId),
      ...overlappingEntries(start, now),
      ...(viewer.role === Role.TECHNICIAN ? { userId: viewer.userId } : {}),
    },
    orderBy: { startedAt: "desc" },
    select: {
      id: true,
      startedAt: true,
      endedAt: true,
      userId: true,
      user: { select: { name: true, active: true } },
      workOrder: { select: { title: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    userName: row.user.name,
    userId: row.userId,
    userActive: row.user.active,
    workOrderTitle: row.workOrder?.title ?? null,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
  }));
}

/** Partes abiertos donde se puede fichar, para el selector. */
export async function listClockableWorkOrders(
  companyId: string,
  viewer: { role: Role; userId: string },
) {
  return getPrisma().workOrder.findMany({
    where: {
      ...tenantScope(companyId),
      status: { in: ["PENDING", "IN_PROGRESS"] },
      ...(viewer.role === Role.TECHNICIAN ? { assignedToId: viewer.userId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, title: true },
  });
}
