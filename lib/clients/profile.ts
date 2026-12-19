import { quoteOverview } from "@/lib/quotes/overview";
import type { QuoteListItem } from "@/lib/quotes/queries";
import { groupDeals } from "./pipeline";
import type { ClientDetail } from "./queries";

const year = new Intl.DateTimeFormat("es-ES", { year: "numeric", timeZone: "Europe/Madrid" });

export function clientProfile(client: Pick<ClientDetail, "id" | "name" | "opportunities" | "workOrders">, quotes: QuoteListItem[]) {
  const { counts, totals, pending, ready } = quoteOverview(quotes);
  const decided = counts.ACCEPTED + counts.REJECTED;
  const rejected = quotes.reduce((sum, q) => q.status === "REJECTED" ? sum + q.totalCents : sum, 0);
  const groups = groupDeals({
    clients: [client],
    deals: client.opportunities,
    quotes: quotes.map(q => ({ ...q, clientId: client.id })),
  }).filter(group => group.open);
  const open = groups.flatMap(group => group.cards);
  const openCents = groups.reduce((sum, group) => sum + group.total, 0);

  const years = new Map<string, { count: number; cents: number }>();
  for (const order of client.workOrders) {
    if (order.status !== "COMPLETED") continue;
    const key = order.completedAt ? year.format(order.completedAt) : "Sin fecha";
    const row = years.get(key) ?? { count: 0, cents: 0 };
    row.count++;
    row.cents += order.totalCents;
    years.set(key, row);
  }

  return {
    counts, totals, pending, ready, rejected, open, openCents, decided,
    acceptance: decided ? Math.round(100 * counts.ACCEPTED / decided) : null,
    years: [...years.entries()].sort(([a], [b]) =>
      a === "Sin fecha" ? 1 : b === "Sin fecha" ? -1 : b.localeCompare(a)),
  };
}

export type ClientProfile = ReturnType<typeof clientProfile>;
