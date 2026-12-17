import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { Role } from "@/lib/generated/prisma/client";

import { viewerFilter, type WorkOrderViewer } from "@/lib/work-orders/queries";

const STALLED_HOURS = 48;

/** Solo para oficina. Cuenta personas, incluso si hay más de una entrada abierta. */
export async function getTeamSummary(companyId: string) {
  const where = { ...tenantScope(companyId), active: true };
  const prisma = getPrisma();
  const [active, clockedIn] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.count({
      where: { ...where, timeEntries: { some: { ...tenantScope(companyId), endedAt: null } } },
    }),
  ]);
  return { active, clockedIn };
}

export type AttentionItem = {
  kind: "unassigned" | "stalled" | "unsigned";
  title: string;
  detail: string;
  count: number;
  href: string;
};

/**
 * Avisos que se resuelven en un toque.
 *
 * Solo aparecen si hay algo que hacer y siempre llevan a la pantalla donde se
 * arregla: un aviso que no se puede resolver es ruido.
 */
export async function getAttention(
  companyId: string,
  viewer: WorkOrderViewer,
): Promise<AttentionItem[]> {
  const prisma = getPrisma();
  const isOffice = viewer.role === Role.ADMIN || viewer.role === Role.MANAGER;
  const scope = { ...tenantScope(companyId), ...viewerFilter(viewer) };

  const stalledBefore = new Date(Date.now() - STALLED_HOURS * 60 * 60 * 1000);

  const [unassigned, stalled, unsigned] = await Promise.all([
    isOffice
      ? prisma.workOrder.count({
          where: {
            ...tenantScope(companyId),
            status: "PENDING",
            assignedToId: null,
          },
        })
      : Promise.resolve(0),
    prisma.workOrder.count({
      where: { ...scope, status: "IN_PROGRESS", startedAt: { lt: stalledBefore } },
    }),
    prisma.workOrder.count({
      where: {
        ...scope,
        status: "COMPLETED",
        attachments: { none: { kind: "SIGNATURE_CLIENT" } },
      },
    }),
  ]);

  const items: AttentionItem[] = [];

  if (unassigned > 0) {
    items.push({
      kind: "unassigned",
      title: "Partes sin asignar",
      detail: "Pendientes de asignar a un técnico.",
      count: unassigned,
      href: "/partes?estado=PENDING",
    });
  }

  if (stalled > 0) {
    items.push({
      kind: "stalled",
      title: "Partes parados",
      detail: `En curso desde hace más de ${STALLED_HOURS} horas.`,
      count: stalled,
      href: "/partes?estado=IN_PROGRESS",
    });
  }

  if (unsigned > 0) {
    items.push({
      kind: "unsigned",
      title: "Completados sin firma",
      detail: "Falta la firma del cliente.",
      count: unsigned,
      href: "/partes?estado=COMPLETED",
    });
  }

  return items;
}

export type ActivityDay = {
  label: string;
  iso: string;
  current: number;
  previous: number;
};

export type WeekSummary = {
  days: ActivityDay[];
  currentTotal: number;
  previousTotal: number;
  delta: number;
};

/**
 * Partes completados en los últimos siete días, con la semana anterior al lado
 * para poder comparar sin leer cifras.
 */
export async function getWeeklyActivity(
  companyId: string,
  viewer: WorkOrderViewer,
): Promise<WeekSummary> {
  const currentStart = new Date();
  currentStart.setDate(currentStart.getDate() - 6);
  currentStart.setHours(0, 0, 0, 0);

  const previousStart = new Date(currentStart);
  previousStart.setDate(previousStart.getDate() - 7);

  const rows = await getPrisma().workOrder.findMany({
    where: {
      ...tenantScope(companyId),
      ...viewerFilter(viewer),
      status: "COMPLETED",
      completedAt: { gte: previousStart },
    },
    select: { completedAt: true },
  });

  const labels = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  // Usar el mismo calendario local que los límites de la consulta. La
  // medianoche local puede pertenecer al día anterior en UTC.
  const calendarDay = (date: Date) =>
    new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString().slice(0, 10);
  const days: ActivityDay[] = [];

  for (let index = 0; index < 7; index += 1) {
    const date = new Date(currentStart);
    date.setDate(date.getDate() + index);

    days.push({
      label: labels[(date.getDay() + 6) % 7] ?? "",
      iso: calendarDay(date),
      current: 0,
      previous: 0,
    });
  }

  for (const row of rows) {
    if (!row.completedAt) {
      continue;
    }

    const time = row.completedAt.getTime();

    if (time >= currentStart.getTime()) {
      const iso = calendarDay(row.completedAt);
      const day = days.find((candidate) => candidate.iso === iso);
      if (day) {
        day.current += 1;
      }
      continue;
    }

    // Mismo día de la semana, siete días antes.
    const nextWeek = new Date(row.completedAt);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const previousIso = calendarDay(nextWeek);
    const day = days.find((candidate) => candidate.iso === previousIso);
    if (day) {
      day.previous += 1;
    }
  }

  const currentTotal = days.reduce((sum, day) => sum + day.current, 0);
  const previousTotal = days.reduce((sum, day) => sum + day.previous, 0);

  return {
    days,
    currentTotal,
    previousTotal,
    delta: currentTotal - previousTotal,
  };
}
