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
    const pending = { select: { id: true } } as const;
    const projects = await tx.project.findMany({
      where: { ...scope, status: "ACTIVE", client: scope },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: {
        id: true, clientId: true, name: true, address: true,
        siteProposal: pending,
        siteReference: { select: { latitude: true, longitude: true, radiusMeters: true } },
        _count: { select: { workOrders: { where: { ...scope, status: "IN_PROGRESS" } } } },
      },
    });
    const loose = await tx.workOrder.findMany({
      where: { ...scope, client: scope, projectId: null, status: { in: ["PENDING", "IN_PROGRESS"] } },
      orderBy: [{ status: "asc" }, { title: "asc" }],
      select: {
        id: true, clientId: true, title: true, status: true, client: { select: { address: true } },
        siteProposal: pending, siteReference: { select: { latitude: true, longitude: true, radiusMeters: true } },
      },
    });
    const checkScope = { worker: scope, expiresAt: { gt: new Date() } };
    const orders = policy && (projects.length || loose.length) ? await tx.workOrder.findMany({
      where: { ...scope, client: scope, OR: [
        { project: { ...scope, status: "ACTIVE", client: scope } },
        { projectId: null, status: { in: ["PENDING", "IN_PROGRESS"] } },
      ],
        siteChecks: { some: checkScope } },
      select: { id: true, projectId: true, siteChecks: {
        where: checkScope, orderBy: [{ occurredAt: "desc" }, { moment: "desc" }],
        take: 1, select: checkFields,
      } },
    }) : [];
    const latestByProject = new Map<string, typeof orders[number]["siteChecks"][number]>();
    for (const { id, projectId: linked, siteChecks } of orders) {
      const projectId = linked ?? "order:" + id;
      const row = siteChecks[0];
      if (!projectId || !row) continue;
      const previous = latestByProject.get(projectId);
      if (!previous || previous.occurredAt < row.occurredAt) latestByProject.set(projectId, row);
    }
    const reads = [];
    const sites = [];
    const targets = [
      ...projects.map(p => ({ ...p, orderId: null })),
      ...loose.map(o => ({
        ...o, orderId: o.id, id: "order:" + o.id, name: o.title, address: o.client.address,
        _count: { workOrders: o.status === "IN_PROGRESS" ? 1 : 0 },
      })),
    ];
    for (const project of targets) {
      const ref = project.siteReference;
      const latest = latestByProject.get(project.id);
      if (latest) reads.push(latest);
      sites.push({
        id: project.id, orderId: project.orderId, pending: !!project.siteProposal, clientId: project.clientId, name: project.name, address: project.address,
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
