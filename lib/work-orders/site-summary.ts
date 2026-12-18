import { accessExpiry } from "@/lib/site-retention";
import { getPrisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { activePolicy } from "./site-service";
import type { Actor } from "./service";

export const checkFields = {
  id: true, workOrderId: true, moment: true, result: true, resolution: true,
  reviewRequestedAt: true, occurredAt: true, expiresAt: true, policyRevision: true,
} as const;
type Row = Prisma.SiteCheckGetPayload<{ select: typeof checkFields }>;

export function summary(row: Row) {
  return {
    moment: row.moment, at: row.occurredAt.toISOString(), expires: row.expiresAt.toISOString(),
    result: row.resolution === "DISREGARD" ? null : row.result,
    pending: !!row.reviewRequestedAt && !row.resolution,
  };
}
export type Summary = ReturnType<typeof summary>;

export async function auditReads(tx: Prisma.TransactionClient, actor: Actor, rows: Row[]) {
  if (!rows.length) return;
  await tx.sitePrivacyAccess.createMany({
    data: rows.map(row => ({
      actorId: actor.userId, companyId: actor.companyId, checkId: row.id,
      revision: row.policyRevision, kind: "READ_RESULT" as const,
      expiresAt: accessExpiry(row.expiresAt),
    })),
  });
}

// Solo se consultan los pares parte/momento que ya pertenecen a la página del destinatario.
export async function checksForInbox(actor: Actor, page: { workOrderId: string; status: string | null }[]) {
  const details = new Map<string, Summary>();
  if (actor.role !== "ADMIN" && actor.role !== "MANAGER") return details;
  const pairs = page.filter(row => row.status === "IN_PROGRESS" || row.status === "COMPLETED")
    .map(row => ({ workOrderId: row.workOrderId, moment: row.status === "IN_PROGRESS" ? "START" as const : "END" as const }));
  if (!pairs.length || !await activePolicy(actor.companyId)) return details;
  const scope = { companyId: actor.companyId };
  const rows = await getPrisma().$transaction(async tx => {
    const found = await tx.siteCheck.findMany({
      where: { workOrder: scope, worker: scope, expiresAt: { gt: new Date() }, OR: pairs },
      select: checkFields,
    });
    await auditReads(tx, actor, found);
    return found;
  });
  for (const row of rows) details.set(row.workOrderId + ":" + row.moment, summary(row));
  return details;
}
