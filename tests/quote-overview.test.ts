import { expect, it } from "vitest";
import { quoteOverview } from "@/lib/quotes/overview";
import type { QuoteListItem } from "@/lib/quotes/queries";

function quote(fields: Partial<QuoteListItem> = {}): QuoteListItem {
  return {
    id: "1", number: "2026-001", title: "Instalación eléctrica", clientName: "Demo",
    projectName: "Casa del río", status: "SENT", expired: false, validUntil: null,
    convertedWorkOrderId: null, totalCents: 100, createdAt: new Date(1),
    sentAt: null, decidedAt: null, ...fields,
  };
}

it("separa caducados y enviados y prioriza los vencimientos próximos", () => {
  const data = [
    quote(), quote({ validUntil: new Date(2) }), quote({ validUntil: new Date(1) }),
    quote({ expired: true }), quote({ status: "DRAFT", expired: true }), quote({ status: "EXPIRED" }),
  ];
  const sent = quoteOverview(data, { status: "SENT" });
  expect(sent.counts).toMatchObject({ SENT: 3, EXPIRED: 3, DRAFT: 0 });
  expect(sent.totals.pending).toBe(300);
  expect(sent.pending.map((item) => item.validUntil)).toEqual([new Date(1), new Date(2), null]);
  expect(quoteOverview(data, { status: "EXPIRED" }).matches).toBe(3);
});

it("no suma dos veces lo convertido y mantiene los indicadores al filtrar", () => {
  const result = quoteOverview([
    quote({ status: "ACCEPTED", convertedWorkOrderId: "parte" }),
    quote({ status: "ACCEPTED", totalCents: 200 }),
    quote({ status: "DRAFT" }), quote({ status: "REJECTED" }), quote(),
  ], { status: "DRAFT" });
  expect(result.totals).toEqual({ all: 600, accepted: 300, converted: 100, pending: 100 });
  expect(result.ready.map((row) => row.totalCents)).toEqual([200]);
  expect(result.amount).toBe(100);
});

it("busca por obra, título, número y cliente y permite llegar más allá de 100 registros", () => {
  const rows = Array.from({ length: 101 }, () => quote());
  for (const term of ["del RIO", "instalacion", "2026-001", "demo"]) {
    const result = quoteOverview(rows, { term, page: 10 });
    expect(result).toMatchObject({ count: 101, matches: 101, current: 6, pages: 6, amount: 10100 });
    expect(result.rows).toHaveLength(1);
  }
  expect(quoteOverview(rows, { term: "inexistente", page: NaN })).toMatchObject({ current: 1, matches: 0 });
});
