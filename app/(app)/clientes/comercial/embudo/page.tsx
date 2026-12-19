import { PipelineBoard } from "@/components/clients/pipeline-board";
import { requireRole } from "@/lib/auth/guards";
import { listClientOptions } from "@/lib/clients/queries";
import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { Role } from "@/lib/generated/prisma/client";
import { quoteTotals } from "@/lib/quotes/domain";

export const metadata = { title: "Embudo de ventas" };
export const instant = false;

export default async function PipelinePage() {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const where = tenantScope(company.id);
  const db = getPrisma();
  const [clients, deals, quotes] = await Promise.all([
    listClientOptions(company.id),
    db.opportunity.findMany({
      where, orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      select: { id: true, clientId: true, quoteId: true, title: true, stage: true, estimateCents: true, version: true },
    }),
    db.quote.findMany({
      where, orderBy: { createdAt: "desc" },
      select: { id: true, number: true, title: true, clientId: true, taxRate: true,
        lines: { select: { quantity: true, unitPriceCents: true } } },
    }),
  ]);

  return <PipelineBoard clients={clients} deals={deals}
    quotes={quotes.map(({ lines, taxRate, ...q }) => ({ ...q, totalCents: quoteTotals(lines, taxRate).totalCents }))} />;
}
