import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { validReference } from "@/lib/work-orders/site-check";
import { activePolicy } from "@/lib/work-orders/site-service";
import { auditReads, checkFields, summary } from "@/lib/work-orders/site-summary";
import type { Actor } from "@/lib/work-orders/service";

export async function activeSites(actor: Actor) {
  if (actor.role !== "MANAGER" && actor.role !== "ADMIN") throw new Error("Acceso restringido.");
  const scope = tenantScope(actor.companyId);
  const policy = await activePolicy(actor.companyId);
  return getPrisma().$transaction(async tx => {
    const projects = await tx.project.findMany({
      where: { ...scope, status: "ACTIVE", client: scope },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: {
        id: true, clientId: true, name: true, address: true,
        siteReference: { select: { latitude: true, longitude: true, radiusMeters: true } },
        _count: { select: { workOrders: { where: { ...scope, status: "IN_PROGRESS" } } } },
      },
    });
    const checkScope = { worker: scope, expiresAt: { gt: new Date() } };
    const orders = policy && projects.length ? await tx.workOrder.findMany({
      where: { ...scope, project: { ...scope, status: "ACTIVE", client: scope },
        siteChecks: { some: checkScope } },
      select: { projectId: true, siteChecks: {
        where: checkScope, orderBy: [{ occurredAt: "desc" }, { moment: "desc" }],
        take: 1, select: checkFields,
      } },
    }) : [];
    const latestByProject = new Map<string, typeof orders[number]["siteChecks"][number]>();
    for (const { projectId, siteChecks } of orders) {
      const row = siteChecks[0];
      if (!projectId || !row) continue;
      const previous = latestByProject.get(projectId);
      if (!previous || previous.occurredAt < row.occurredAt) latestByProject.set(projectId, row);
    }
    const reads = [];
    const sites = [];
    for (const project of projects) {
      const ref = project.siteReference;
      const latest = latestByProject.get(project.id);
      if (latest) reads.push(latest);
      sites.push({
        id: project.id, clientId: project.clientId, name: project.name, address: project.address,
        inProgress: project._count.workOrders,
        point: validReference(ref) ? { latitude: ref.latitude, longitude: ref.longitude } : null,
        check: latest ? { ...summary(latest), workOrderId: latest.workOrderId } : null,
      });
    }
    await auditReads(tx, actor, reads);
    return sites;
  });
}

export type ActiveSite = Awaited<ReturnType<typeof activeSites>>[number];
