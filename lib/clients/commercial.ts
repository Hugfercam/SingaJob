import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { listQuotes } from "@/lib/quotes/queries";
import { quoteOverview } from "@/lib/quotes/overview";

import { followUpDays, nextMadridMidnight } from "./domain";

export async function commercialPanel(companyId: string, now = new Date()) {
  const scope = tenantScope(companyId);
  // El seguimiento se introduce como día, aunque se guarda a las 09:00.
  const [contacts, sent] = await Promise.all([
    getPrisma().client.findMany({
      where: {
        ...scope,
        OR: [
          { nextFollowUpAt: { lt: nextMadridMidnight(now) } },
          { status: "POTENTIAL", nextFollowUpAt: null },
        ],
      },
      select: {
        id: true, name: true, phone: true, contactName: true, contactPhone: true,
        nextFollowUpAt: true, owner: { select: { name: true } },
      },
      orderBy: [{ nextFollowUpAt: "asc" }, { name: "asc" }, { id: "asc" }],
    }),
    listQuotes(scope.companyId, "SENT"),
  ]);

  const dated = contacts.flatMap(contact => {
    const date = contact.nextFollowUpAt;
    if (!date) return [];
    return [{ ...contact, date, overdue: followUpDays(date, now) > 0 }];
  });
  const quotes = sent.filter(q => !q.convertedWorkOrderId);
  const { pending, totals } = quoteOverview(quotes);

  return {
    dated,
    overdue: dated.filter(c => c.overdue).length,
    unscheduled: contacts.filter(c => !c.nextFollowUpAt),
    pending,
    expired: quotes.filter(q => q.expired),
    totalCents: totals.pending,
  };
}

export type CommercialPanel = Awaited<ReturnType<typeof commercialPanel>>;
