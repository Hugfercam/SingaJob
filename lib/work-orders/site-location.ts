import { apiError, getActor } from "@/lib/api/auth";
import { getPrisma } from "@/lib/db";
import { matchesSender } from "@/lib/offline/owner";
import { validReference } from "./site-check";

type Context = { params: Promise<{ id: string }> };
const denied = () => apiError(403, "No se puede acceder a esta ubicación.");
const conflict = () => apiError(409, "La ubicación ha cambiado. Recarga la ficha.");
const fields = { latitude: true, longitude: true, radiusMeters: true } as const;
const locations = {
  siteReference: { select: { ...fields, validatedAt: true } },
  siteProposal: { select: { ...fields, id: true } },
} as const;

export async function locationRequest(request: Request, context: Context, viaOrder: boolean, write: boolean) {
  const actor = await getActor();
  if (!actor || !request.headers.has("X-SignaJob-Owner") || !matchesSender(request, actor)) return denied();
  const office = actor.role === "ADMIN" || actor.role === "MANAGER";
  if (!office && (!viaOrder || actor.role !== "TECHNICIAN")) return denied();
  const { id } = await context.params;
  const input = write ? await request.json().catch(() => null) : null;
  const scope = { companyId: actor.companyId };
  try {
    return await getPrisma().$transaction(async tx => {
      const order = viaOrder ? await tx.workOrder.findFirst({
        where: { ...scope, id, client: scope,
          ...(!office && { status: { in: ["PENDING", "IN_PROGRESS"] } }),
          ...(!office && { assignedToId: actor.userId }) },
        select: { ...locations, status: true, clientId: true, projectId: true, client: { select: { address: true } } },
      }) : null;
      if (viaOrder && !order) return denied();
      const closed = order && (order.status === "COMPLETED" || order.status === "CANCELLED");
      if (closed && (!office || order.projectId || !order.siteProposal || (write && input?.action !== "reject"))) return denied();
      const projectId = viaOrder ? order?.projectId : id;
      const project = projectId ? await tx.project.findFirst({
        where: { ...scope, id: projectId, client: scope, ...(order && { clientId: order.clientId }) },
        select: { ...locations, address: true },
      }) : null;
      if (projectId && !project) return denied();
      const target = project ?? order;
      if (!target) return denied();
      const reference = target.siteReference;
      const proposal = target.siteProposal;
      const reply = (data: object) => Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
      if (!write) return reply({
        reference, proposal: office ? proposal : null, pending: !!proposal,
        address: project?.address ?? order?.client.address ?? "", projectId: projectId ?? null,
      });
      if (!input || input.confirmed !== true) return apiError(400, "Confirma primero la operación.");
      if (viaOrder && input.projectId !== projectId) return conflict();
      if ((reference?.validatedAt.toISOString() ?? null) !== input.previous) return conflict();
      if (office && (proposal?.id ?? null) !== (input.proposalId ?? null)) return conflict();
      if (input.action === "reject") {
        if (!office || !proposal) return denied();
        await tx.siteProposal.delete({ where: { id: proposal.id } });
        return reply({ rejected: true });
      }
      if (!office && input.action !== "propose") return denied();
      if (office && input.action && input.action !== "validate") return denied();
      if (!validReference(input)) return apiError(400, "Revisa el punto y el radio.");
      const { latitude, longitude, radiusMeters } = input;
      const point = { latitude, longitude, radiusMeters };
      if (!office) {
        if (proposal) return conflict();
        await tx.siteProposal.create({ data: { ...point, ...(projectId ? { projectId } : { workOrderId: id }) } });
        return reply({ pending: true });
      }
      const data = { ...point, validatedAt: new Date() };
      if (projectId) {
        if (reference) await tx.siteReference.update({ where: { projectId, validatedAt: reference.validatedAt }, data });
        else await tx.siteReference.create({ data: { projectId, ...data } });
      } else {
        const workOrderId = id;
        if (reference) await tx.workOrderReference.update({ where: { workOrderId, validatedAt: reference.validatedAt }, data });
        else await tx.workOrderReference.create({ data: { workOrderId, ...data } });
      }
      if (proposal) await tx.siteProposal.delete({ where: { id: proposal.id } });
      return reply({ validatedAt: data.validatedAt });
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    if (["P2002", "P2025", "P2034"].includes((error as { code?: string })?.code ?? "")) return conflict();
    return apiError(503, "No se pudo confirmar la ubicación. Recarga la ficha.");
  }
}
