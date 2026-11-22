import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import type { Role, WorkOrderStatus } from "@/lib/generated/prisma/client";
import { entryDurationMs } from "@/lib/time-tracking/format";

export type TeamWorkOrder = {
  id: string;
  title: string;
  status: WorkOrderStatus;
};

export type TeamMember = {
  id: string;
  name: string;
  role: Role;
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
    createdAt: Date;
  }[];
  summary: {
    activePeople: number;
    openWorkOrders: number;
    unassignedCount: number;
    hoursThisWeekMs: number;
  };
};

/** Lunes a las 00:00 de la semana en curso. */
function startOfWeek(now: Date): Date {
  const start = new Date(now);
  const day = (start.getDay() + 6) % 7;

  start.setDate(start.getDate() - day);
  start.setHours(0, 0, 0, 0);

  return start;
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
        select: { id: true, name: true, role: true, skills: true, phone: true },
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
          status: "PENDING",
          assignedToId: null,
        },
        orderBy: { createdAt: "asc" },
        take: 20,
        select: {
          id: true,
          title: true,
          createdAt: true,
          client: { select: { name: true } },
        },
      }),
      prisma.workOrder.groupBy({
        by: ["assignedToId"],
        where: {
          ...tenantScope(companyId),
          status: "COMPLETED",
          completedAt: { gte: weekStart },
          assignedToId: { not: null },
        },
        _count: { _all: true },
      }),
      prisma.timeEntry.findMany({
        where: { ...tenantScope(companyId), startedAt: { gte: weekStart } },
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
    const openEntry = myEntries.find((entry) => entry.endedAt === null);

    return {
      id: user.id,
      name: user.name,
      role: user.role,
      skills: user.skills,
      phone: user.phone,
      openCount: mine.length,
      completedThisWeek: completedByUser.get(user.id) ?? 0,
      hoursThisWeekMs: myEntries.reduce(
        (sum, entry) => sum + entryDurationMs(entry, now),
        0,
      ),
      clockedInSince: openEntry?.startedAt ?? null,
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
      createdAt: order.createdAt,
    })),
    summary: {
      activePeople: users.length,
      openWorkOrders: openWorkOrders.length,
      unassignedCount: unassigned.length,
      hoursThisWeekMs: members.reduce(
        (sum, member) => sum + member.hoursThisWeekMs,
        0,
      ),
    },
  };
}
