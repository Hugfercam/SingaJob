import { normalizeSearchTerm } from "@/lib/domain/search";
import type { QuoteStatus } from "@/lib/generated/prisma/client";
import type { QuoteListItem } from "./queries";

export function displayStatus(quote: Pick<QuoteListItem, "expired" | "status">): QuoteStatus {
  return quote.expired ? "EXPIRED" : quote.status;
}

function searchable(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ");
}

export function quoteOverview(
  quotes: QuoteListItem[],
  { term = "", status, page = 1 }: { term?: string; status?: QuoteStatus; page?: number } = {},
) {
  const search = searchable(normalizeSearchTerm(term));
  const results = quotes.filter((quote) => !search ||
    searchable([quote.number, quote.title, quote.clientName, quote.projectName].join(" ")).includes(search),
  );
  const counts: Record<QuoteStatus, number> = {
    DRAFT: 0, SENT: 0, ACCEPTED: 0, REJECTED: 0, EXPIRED: 0,
  };
  const totals = { all: 0, pending: 0, accepted: 0, converted: 0 };
  const pending: QuoteListItem[] = [];
  const ready: QuoteListItem[] = [];
  for (const quote of results) {
    const state = displayStatus(quote);
    counts[state]++;
    totals.all += quote.totalCents;
    if (state === "SENT") {
      totals.pending += quote.totalCents;
      pending.push(quote);
    }
    if (state === "ACCEPTED") {
      totals.accepted += quote.totalCents;
      if (quote.convertedWorkOrderId) totals.converted += quote.totalCents;
      else ready.push(quote);
    }
  }

  pending.sort((a, b) => (a.validUntil?.getTime() ?? Infinity) - (b.validUntil?.getTime() ?? Infinity));
  const filtered = status ? results.filter((quote) => displayStatus(quote) === status) : results;
  const pageSize = 20;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Number.isSafeInteger(page) ? Math.min(pages, Math.max(1, page)) : 1;
  return {
    counts, totals, pending, ready, pages, current,
    count: results.length,
    matches: filtered.length,
    amount: filtered.reduce((sum, quote) => sum + quote.totalCents, 0),
    rows: filtered.slice((current - 1) * pageSize, current * pageSize),
  };
}
