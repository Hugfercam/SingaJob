import { accessExpiry } from "@/lib/site-retention";
import { apiError, getActor } from "@/lib/api/auth";
import { getPrisma } from "@/lib/db";
import { matchesSender } from "@/lib/offline/owner";
import { reasons, resolutions } from "@/lib/work-orders/site-check";
import { activePolicy, siteFor } from "@/lib/work-orders/site-service";
import type { Actor } from "@/lib/work-orders/service";

type Context = { params: Promise<{ id: string }> };
const denied = () => apiError(403, "No puedes acceder a esta comprobación.");
const reply = (data: object) => Response.json(data, { headers: { "Cache-Control": "private, no-store" } });

async function account(request: Request) {
  const actor = await getActor();
  return actor && request.headers.has("X-SignaJob-Owner") && matchesSender(request, actor) ? actor : null;
}

function scope(actor: Actor, workOrderId: string) {
  const own = actor.role === "TECHNICIAN";
  return {
    workOrderId, expiresAt: { gt: new Date() },
    workOrder: { companyId: actor.companyId, ...(own && { assignedToId: actor.userId }) },
    worker: { companyId: actor.companyId },
    ...(own && { workerId: actor.userId }),
  };
}

function trace(actor: Actor, row: { id: string; policyRevision: number; expiresAt: Date }) {
  return { companyId: actor.companyId, actorId: actor.userId, checkId: row.id,
    revision: row.policyRevision, expiresAt: accessExpiry(row.expiresAt) };
}

export async function GET(request: Request, context: Context) {
  const actor = await account(request);
  if (!actor) return denied();
  const { id } = await context.params;
  const moment = new URL(request.url).searchParams.get("moment");
  if (moment !== null) {
    if (actor.role !== "TECHNICIAN" || !["START", "END"].includes(moment)) return denied();
    const policy = await activePolicy(actor.companyId);
    if (!policy || !(moment === "START" ? policy.start : policy.end)) return denied();
    const current = await siteFor(actor, id);
    if (!current || current.status !== (moment === "START" ? "PENDING" : "IN_PROGRESS")) return denied();
    const ref = current.ref;
    return reply({ revision: policy.revision, reference: ref && {
      latitude: ref.latitude, longitude: ref.longitude, radiusMeters: ref.radiusMeters,
      referenceAt: ref.validatedAt.getTime(),
    } });
  }
  const checks = await getPrisma().$transaction(async tx => {
    const rows = await tx.siteCheck.findMany({
      where: scope(actor, id), orderBy: { occurredAt: "asc" },
      select: { id: true, moment: true, result: true, occurredAt: true, reason: true,
        resolution: true, policyRevision: true, expiresAt: true },
    });
    if (rows.length) await tx.sitePrivacyAccess.createMany({
      data: rows.map(row => ({ ...trace(actor, row), kind: "READ_RESULT" as const })),
    });
    return rows.map(({ id, moment, result, occurredAt, expiresAt, reason, resolution }) =>
      ({ id, moment, result, occurredAt, expiresAt, reason, resolution }));
  });
  return reply({ checks });
}

export async function POST(request: Request, context: Context) {
  const actor = await account(request);
  if (!actor) return denied();
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const own = actor.role === "TECHNICIAN";
  const choice = own ? body?.reason : body?.resolution;
  if (typeof body?.id !== "string" || typeof choice !== "string" ||
      !Object.hasOwn(own ? reasons : resolutions, choice)) return apiError(400, "Elige una opción válida.");
  const saved = await getPrisma().$transaction(async tx => {
    const where = {
      ...scope(actor, id), id: body.id, reviewedAt: null,
      reviewRequestedAt: own ? null : { not: null },
    };
    const row = await tx.siteCheck.findFirst({ where, select: { id: true, policyRevision: true, expiresAt: true } });
    if (!row) return false;
    const updated = await tx.siteCheck.updateMany({ where, data: own
      ? { reviewRequestedAt: new Date(), reason: body.reason }
      : { reviewedAt: new Date(), resolution: body.resolution },
    });
    if (!updated.count) return false;
    await tx.sitePrivacyAccess.create({ data: {
      ...trace(actor, row), kind: own ? "REQUEST_REVIEW" : "REVIEW_RESULT",
    } });
    return true;
  });
  return saved ? reply({ ok: true }) : apiError(409, "La comprobación ya no está disponible para esta acción.");
}
