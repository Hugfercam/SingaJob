import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { followUpReason } from "./follow-up";

// undefined incluye a todo el equipo y null solo clientes sin responsable.
export async function quoteReminders(companyId: string, now: Date, ownerId?: string | null) {
  const scope = tenantScope(companyId);
  const quotes = await getPrisma().quote.findMany({
    where: {
      ...scope, client: { ...scope, ownerId }, status: { in: ["SENT", "EXPIRED"] },
      sentAt: { not: null }, convertedWorkOrderId: null,
    },
    select: {
      id: true, number: true, title: true, status: true, sentAt: true, validUntil: true,
      convertedWorkOrderId: true, client: { select: { name: true } },
      followUps: { where: scope, orderBy: { occurredAt: "desc" }, take: 1, select: { occurredAt: true } },
    },
    orderBy: [{ validUntil: "asc" }, { sentAt: "asc" }, { id: "asc" }],
  });
  return quotes.flatMap(q => {
    const alert = followUpReason(q, now);
    return alert ? [{ id: q.id, number: q.number, title: q.title, client: q.client.name, ...alert }] : [];
  });
}

export type QuoteReminder = Awaited<ReturnType<typeof quoteReminders>>[number];
