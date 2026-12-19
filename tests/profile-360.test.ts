import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ClientOverview, ClientOpportunities } from "@/components/clients/client-overview";
import { clientProfile } from "@/lib/clients/profile";
import { clientHistory } from "@/lib/clients/history";
import type { QuoteListItem } from "@/lib/quotes/queries";

const client = { id: "c", name: "Olivo", workOrders: [], opportunities: [] };
const deal = {
  id: "d", clientId: "c", version: 1, title: "Reforma", stage: "NEGOTIATING" as const, quoteId: "q",
  estimateCents: 50000, createdAt: new Date(10), updatedAt: new Date(50),
};
const quote: QuoteListItem = {
  id: "q", title: "Cocina", number: "2026-001", clientName: "Olivo", projectName: null,
  status: "SENT", expired: false, validUntil: null, convertedWorkOrderId: null,
  createdAt: new Date(10), sentAt: new Date(20), decidedAt: null, totalCents: 12100,
};

it("separa pendientes, caducados y decisiones sin contar dos veces las conversiones", () => {
  const p = clientProfile(client, [
    quote, { ...quote, status: "DRAFT" }, { ...quote, expired: true }, { ...quote, status: "EXPIRED" },
    { ...quote, status: "ACCEPTED" }, { ...quote, status: "ACCEPTED", convertedWorkOrderId: "parte" },
    { ...quote, status: "REJECTED" },
  ]);
  expect(p.acceptance).toBe(67);
  expect(p.decided).toBe(3);
  expect(p.counts).toEqual({ SENT: 1, EXPIRED: 2, DRAFT: 1, ACCEPTED: 2, REJECTED: 1 });
  expect(p.totals.accepted).toBe(24200);
  expect(p.rejected).toBe(12100);
  expect(p.ready).toHaveLength(1);
  expect(p.pending).toHaveLength(1);
});

it("usa el total con IVA de la oferta vinculada, admite cero y omite oportunidades cerradas", () => {
  const p = clientProfile({ ...client, opportunities: [
    deal, { ...deal, id: "b", quoteId: null }, { ...deal, id: "c", stage: "WON", quoteId: null },
    { ...deal, id: "e", stage: "LOST", quoteId: null }, { ...deal, id: "f", quoteId: null, estimateCents: null },
  ] }, [quote]);
  expect(p.openCents).toBe(62100);
  expect(p.open).toHaveLength(3);
  expect(clientProfile({ ...client, opportunities: [deal] }, [{ ...quote, totalCents: 0 }]).openCents).toBe(0);
  const html = renderToStaticMarkup(createElement(ClientOpportunities, { profile: p }));
  expect(html).toContain("/clientes/comercial/embudo#oportunidad-d");
  expect(html).toContain("Sin estimar");
  expect(html).toContain("Consultar respuesta");
  expect(html).not.toContain("Preparar parte");
});

it("distingue la ausencia de decisiones de una aceptación del cero por ciento", () => {
  const profile = clientProfile(client, []);
  expect(profile.acceptance).toBeNull();
  const totals = { projects: 0, workOrders: 0, completed: 0, revenueCents: 0 };
  expect(renderToStaticMarkup(createElement(ClientOverview, { profile, totals }))).toContain("Sin decisiones");
  expect(clientProfile(client, [{ ...quote, status: "REJECTED" }]).acceptance).toBe(0);
});

it("agrupa por cierre en Madrid, conserva los importes sin fecha y excluye anulados", () => {
  const order = { id: "o", title: "Obra", status: "COMPLETED" as const, completedAt: new Date("2025-12-31T23:10:00Z"), totalCents: 2500 };
  const p = clientProfile({ ...client, workOrders: [
    order, { ...order, completedAt: new Date("2025-03-01") }, { ...order, completedAt: null },
    { ...order, status: "CANCELLED" }, { ...order, status: "IN_PROGRESS" },
  ] }, []);
  expect(p.years.map(([key, row]) => [key, row.cents])).toEqual([["2026", 2500], ["2025", 2500], ["Sin fecha", 2500]]);
});

it("muestra la decisión vigente y la última edición sin inventar transiciones", () => {
  const history = clientHistory([], [
    { ...quote, status: "ACCEPTED", decidedAt: new Date(30) },
    { ...quote, id: "otro", sentAt: null, decidedAt: new Date(40) },
  ], [], [deal]);
  expect(history.map(e => e.key)).toEqual(["update-d", "decision-q", "quote-q", "deal-d"]);
  expect(history[1].label).toBe("Presupuesto aceptado");
  expect(clientHistory([], [], [], [{ ...deal, version: 0 }])).toHaveLength(1);
});
