import { resultExpiry } from "@/lib/site-retention";
import { getPrisma } from "@/lib/db";
import { parseDraft, policyFields } from "@/lib/site-policy";
import type { Actor } from "./service";
import { parseCheck, validReference, type CheckOptions } from "./site-check";

export async function activePolicy(companyId: string): Promise<CheckOptions | null> {
  const policy = await getPrisma().sitePolicy.findUnique({
    where: { companyId }, select: { enabled: true, revision: true, draft: true },
  });
  if (!policy?.enabled) return null;
  const draft = parseDraft(policy.draft);
  if (!draft?.days || (!draft.start && !draft.end) ||
      Object.keys(policyFields).some(key => !draft[key as keyof typeof policyFields])) return null;
  return { start: draft.start, end: draft.end, revision: policy.revision, days: draft.days };
}

export async function siteFor(actor: Actor, id: string) {
  const order = await getPrisma().workOrder.findFirst({
    where: { id, companyId: actor.companyId, assignedToId: actor.userId },
    select: { status: true, projectId: true, siteReference: true, project: { select: { companyId: true, siteReference: true } } },
  });
  if (!order) return null;
  const ref = order.projectId === null ? order.siteReference :
    order.project?.companyId === actor.companyId ? order.project.siteReference : null;
  return { status: order.status, ref: validReference(ref) ? ref : null };
}

// La comprobación complementa el cambio ya confirmado. Si falla, el parte sigue guardado.
export async function saveCheck(actor: Actor, workOrderId: string, status: "IN_PROGRESS" | "COMPLETED",
  value: unknown, confirmed: Date) {
  if (actor.role !== "TECHNICIAN") return;
  const check = parseCheck(value);
  if (!check) return;
  const policy = await activePolicy(actor.companyId);
  const start = status === "IN_PROGRESS";
  if (!policy || check.revision !== policy.revision || !(start ? policy.start : policy.end)) return;
  const current = await siteFor(actor, workOrderId);
  if (!current) return;
  const occurredAt = new Date(Math.min(check.occurredAt, confirmed.getTime()));
  const expiresAt = resultExpiry(occurredAt, policy.days);
  if (expiresAt <= confirmed) return;
  const referenceAt = current.ref?.validatedAt.getTime();
  const valid = referenceAt && referenceAt === check.referenceAt && referenceAt <= occurredAt.getTime()
    && check.occurredAt <= confirmed.getTime() + 30000;
  await getPrisma().siteCheck.createMany({
    data: [{
      workOrderId, workerId: actor.userId, policyRevision: policy.revision,
      moment: start ? "START" : "END", result: valid ? check.result : "UNVERIFIED",
      occurredAt, expiresAt,
    }],
    skipDuplicates: true,
  });
}
