import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import type { ClientStatus } from "@/lib/generated/prisma/client";
import { lineTotalCents } from "@/lib/work-orders/money";

import { nextMadridMidnight, sortByAttention, type AttentionReason } from "./domain";

export type CrmSummary = {
  total: number;
  active: number;
  potential: number;
  overdueFollowUps: number;
  staleActive: number;
  revenueThisMonthCents: number;
};

/**
 * Cifras de cabecera de la cartera.
 *
 * Se calculan al pintar; para una cartera de decenas o cientos de clientes es
 * más simple y suficientemente rápido que mantener contadores.
 */
export async function getCrmSummary(companyId: string): Promise<CrmSummary> {
  const prisma = getPrisma();
  const now = new Date();

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const staleBefore = new Date(now.getTime() - 30 * 86_400_000);

  const [groups, overdue, stale, lines] = await Promise.all([
    prisma.client.groupBy({
      by: ["status"],
      where: tenantScope(companyId),
      _count: { _all: true },
    }),
    prisma.client.count({
      where: {
        ...tenantScope(companyId),
        nextFollowUpAt: { lt: nextMadridMidnight(now) },
      },
    }),
    prisma.client.count({
      where: {
        ...tenantScope(companyId),
        status: "ACTIVE",
        OR: [{ lastContactAt: null }, { lastContactAt: { lt: staleBefore } }],
      },
    }),
    prisma.workOrderLine.findMany({
      where: {
        ...tenantScope(companyId),
        workOrder: { status: "COMPLETED", completedAt: { gte: monthStart } },
      },
      select: { quantity: true, unitPriceCents: true },
    }),
  ]);

  const byStatus: Record<ClientStatus, number> = {
    POTENTIAL: 0,
    ACTIVE: 0,
    INACTIVE: 0,
    LOST: 0,
  };

  for (const group of groups) {
    byStatus[group.status] = group._count._all;
  }

  return {
    total: Object.values(byStatus).reduce((sum, value) => sum + value, 0),
    active: byStatus.ACTIVE,
    potential: byStatus.POTENTIAL,
    overdueFollowUps: overdue,
    staleActive: stale,
    revenueThisMonthCents: lines.reduce(
      (sum, line) => sum + lineTotalCents(line.quantity, line.unitPriceCents),
      0,
    ),
  };
}

export type AttentionClient = {
  id: string;
  name: string;
  phone: string | null;
  status: ClientStatus;
  reason: AttentionReason;
};

/**
 * Clientes que piden acción, como mucho `limit`.
 *
 * Se traen solo los campos necesarios y se ordena con la regla de dominio, que
 * es la misma que se usa en las pruebas.
 */
export async function getAttentionClients(
  companyId: string,
  limit = 5,
  now: Date = new Date(),
): Promise<AttentionClient[]> {
  const clients = await getPrisma().client.findMany({
    where: {
      ...tenantScope(companyId),
      status: { in: ["ACTIVE", "POTENTIAL"] },
    },
    select: {
      id: true,
      name: true,
      phone: true,
      status: true,
      lastContactAt: true,
      nextFollowUpAt: true,
      createdAt: true,
    },
    take: 200,
  });

  return sortByAttention(clients, now)
    .slice(0, limit)
    .map(({ client, reason }) => ({
      id: client.id,
      name: client.name,
      phone: client.phone,
      status: client.status,
      reason,
    }));
}
