import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import type { Role, WorkOrderStatus } from "@/lib/generated/prisma/client";
import type { EntryLike } from "@/lib/time-tracking/format";
import { durationWithin, overlappingEntries, startOfWeek } from "@/lib/time-tracking/period";

export type TeamWorkOrder = {
  id: string;
  title: string;
  status: WorkOrderStatus;
};

export type TeamMember = {
  id: string;
  name: string;
  role: Role;
  email: string;
  skills: string[];
  phone: string | null;
  openCount: number;
  completedThisWeek: number;
  hoursThisWeekMs: number;
  /** Jornada abierta ahora mismo, si la hay. */
  clockedInSince: Date | null;
  openWorkOrders: TeamWorkOrder[];
};

export type TeamBoard = {
  members: TeamMember[];
  unassigned: {
    id: string;
    title: string;
    clientName: string;
    status: WorkOrderStatus;
    createdAt: Date;
  }[];
  summary: {
    activePeople: number;
    clockedIn: number;
    openWorkOrders: number;
    unassignedCount: number;
    hoursThisWeekMs: number;
  };
};

const memberFields = {
  id: true, name: true, email: true, role: true, skills: true, phone: true,
} as const;

function weeklySummary(entries: EntryLike[], weekStart: Date, now: Date) {
  const hoursThisWeekMs = entries.reduce(
    (sum, entry) => sum + durationWithin(entry, weekStart, now), 0,
  );
  return {
    hoursThisWeekMs,
    clockedInSince: entries.find((entry) => !entry.endedAt)?.startedAt ?? null,
  };
}

/**
 * Tablero de equipo: quién trabaja, en qué y cuánto lleva esta semana.
 *
 * Se calcula al pintar. Con una plantilla de decenas de personas y una semana de
 * fichajes, es más simple que mantener agregados y siempre está al día.
 */
export async function getTeamBoard(
  companyId: string,
  now: Date = new Date(),
): Promise<TeamBoard> {
  const prisma = getPrisma();
  const weekStart = startOfWeek(now);

  const [users, openWorkOrders, unassigned, completed, entries] =
    await Promise.all([
      prisma.user.findMany({
        where: { ...tenantScope(companyId), active: true },
        orderBy: [{ role: "asc" }, { name: "asc" }],
        select: memberFields,
      }),
      prisma.workOrder.findMany({
        where: {
          ...tenantScope(companyId),
          status: { in: ["PENDING", "IN_PROGRESS"] },
          assignedToId: { not: null },
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          title: true,
          status: true,
          assignedToId: true,
        },
      }),
      prisma.workOrder.findMany({
        where: {
          ...tenantScope(companyId),
          status: { in: ["PENDING", "IN_PROGRESS"] },
          assignedToId: null,
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          title: true,
          status: true,
          createdAt: true,
          client: { select: { name: true } },
        },
      }),
      prisma.workOrder.groupBy({
        by: ["assignedToId"],
        where: {
          ...tenantScope(companyId),
          status: "COMPLETED",
          completedAt: { gte: weekStart, lte: now },
          assignedToId: { not: null },
        },
        _count: { _all: true },
      }),
      prisma.timeEntry.findMany({
        where: { ...tenantScope(companyId), ...overlappingEntries(weekStart, now) },
        select: { userId: true, startedAt: true, endedAt: true },
      }),
    ]);

  const completedByUser = new Map<string, number>();

  for (const row of completed) {
    if (row.assignedToId) {
      completedByUser.set(row.assignedToId, row._count._all);
    }
  }

  const members: TeamMember[] = users.map((user) => {
    const mine = openWorkOrders.filter((order) => order.assignedToId === user.id);
    const myEntries = entries.filter((entry) => entry.userId === user.id);

    return {
      ...user,
      openCount: mine.length,
      completedThisWeek: completedByUser.get(user.id) ?? 0,
      ...weeklySummary(myEntries, weekStart, now),
      openWorkOrders: mine.slice(0, 3).map((order) => ({
        id: order.id,
        title: order.title,
        status: order.status,
      })),
    };
  });

  return {
    members,
    unassigned: unassigned.map((order) => ({
      id: order.id,
      title: order.title,
      clientName: order.client.name,
      status: order.status,
      createdAt: order.createdAt,
    })),
    summary: {
      activePeople: users.length,
      clockedIn: members.filter((member) => member.clockedInSince).length,
      openWorkOrders: openWorkOrders.length + unassigned.length,
      unassignedCount: unassigned.length,
      hoursThisWeekMs: members.reduce(
        (sum, member) => sum + member.hoursThisWeekMs,
        0,
      ),
    },
  };
}

/** Ficha de un miembro activo. Solo se leen los datos visibles en Equipo. */
export async function getTeamMember(companyId: string, id: string, now = new Date()) {
  const prisma = getPrisma();
  const scope = tenantScope(companyId);
  const member = await prisma.user.findFirst({
    where: { ...scope, id, active: true },
    select: memberFields,
  });
  if (!member) return null;

  const weekStart = startOfWeek(now);
  const assigned = { ...scope, assignedToId: id };
  const orderFields = {
    id: true, title: true, status: true, completedAt: true, startedAt: true,
    client: { select: { name: true } },
    project: { select: { name: true } },
  } as const;

  const [open, recent, completedThisWeek, entries] = await Promise.all([
    prisma.workOrder.findMany({
      where: { ...assigned, status: { in: ["PENDING", "IN_PROGRESS"] } },
      select: orderFields,
      orderBy: [{ startedAt: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }],
    }),
    prisma.workOrder.findMany({
      where: { ...assigned, status: "COMPLETED", completedAt: { lte: now } },
      select: orderFields,
      orderBy: { completedAt: "desc" },
      take: 8,
    }),
    prisma.workOrder.count({
      where: { ...assigned, status: "COMPLETED", completedAt: { gte: weekStart, lte: now } },
    }),
    prisma.timeEntry.findMany({
      where: { ...scope, userId: id, ...overlappingEntries(weekStart, now) },
      select: { startedAt: true, endedAt: true },
      orderBy: { startedAt: "desc" },
    }),
  ]);

  return { ...member, open, recent, completedThisWeek, ...weeklySummary(entries, weekStart, now) };
}
