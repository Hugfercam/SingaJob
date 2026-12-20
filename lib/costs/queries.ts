import { requireRole } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { Role } from "@/lib/generated/prisma/client";
import { projectBalance } from "./domain";

export async function costAccess() {
  const { company, user } = await requireRole(Role.ADMIN, Role.MANAGER);
  return { scope: tenantScope(company.id), actor: user.id };
}

export async function costTeam() {
  const { scope } = await costAccess();
  return getPrisma().user.findMany({
    where: scope, orderBy: [{ active: "desc" }, { name: "asc" }],
    select: {
      id: true, name: true, active: true, role: true,
      laborRates: { where: scope, orderBy: { validFrom: "desc" }, select: { validFrom: true, cents: true } },
    },
  });
}

export async function costReport(projectId?: string) {
  const { scope } = await costAccess();
  const db = getPrisma();
  const [projects, rates, unlinked] = await Promise.all([
    db.project.findMany({
      where: { ...scope, id: projectId, client: scope },
      orderBy: { name: "asc" },
      select: {
        id: true, name: true, status: true, clientId: true, client: { select: { name: true } },
        costPlan: true,
        expenses: {
          where: projectId ? scope : { ...scope, voidedAt: null },
          select: { id: true, kind: true, description: true, cents: true, spentOn: true, voidedAt: true },
          orderBy: [{ spentOn: "desc" }, { createdAt: "desc" }],
        },
        quotes: {
          where: { ...scope, status: "ACCEPTED", client: scope },
          select: { id: true, clientId: true, number: true, title: true,
            lines: { select: { quantity: true, unitPriceCents: true } } },
        },
        workOrders: {
          where: { ...scope, client: scope },
          select: {
            id: true, clientId: true, title: true,
            timeEntries: {
              where: { ...scope, user: scope },
              select: { id: true, startedAt: true, endedAt: true, userId: true, user: { select: { name: true } } },
              orderBy: { startedAt: "desc" },
            },
          },
        },
      },
    }),
    db.laborRate.findMany({ where: scope, select: { userId: true, validFrom: true, cents: true } }),
    projectId ? 0 : db.timeEntry.count({ where: {
      ...scope, endedAt: { not: null }, OR: [{ workOrderId: null }, { workOrder: { ...scope, projectId: null } }],
    } }),
  ]);
  const byUser = new Map<string, typeof rates>();
  for (const rate of rates) {
    if (!byUser.has(rate.userId)) byUser.set(rate.userId, []);
    byUser.get(rate.userId)!.push(rate);
  }
  const rows = projects.map(p => {
    const project = {
      ...p, quotes: p.quotes.filter(q => q.clientId === p.clientId),
      workOrders: p.workOrders.filter(o => o.clientId === p.clientId),
    };
    return { project, ...projectBalance(project, byUser) };
  });
  return { rows, byUser, unlinked };
}

export type CostRow = Awaited<ReturnType<typeof costReport>>["rows"][number];
