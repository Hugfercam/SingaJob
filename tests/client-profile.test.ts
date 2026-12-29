import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QuoteForm } from "@/components/quotes/quote-form";
import { expect, it, vi } from "vitest";
import { clientHistory } from "@/lib/clients/history";
import { getClientDetail } from "@/lib/clients/queries";
import { listQuotes } from "@/lib/quotes/queries";

const db = vi.hoisted(() => ({
  quote: { findMany: vi.fn() },
  client: { findFirst: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => db }));

it("ordena por el momento real del contacto, envío y cierre", () => {
  const quote = { title: "Cocina", number: "P1", id: "p" };
  const order = { id: "o", title: "Visita", completedAt: new Date(30) };
  const entries = clientHistory(
    [{ kind: "CALL", body: "Medición", occurredAt: new Date(10), authorName: "Demo", id: "n" }],
    [{ ...quote, sentAt: new Date(20) }, { ...quote, id: "borrador", sentAt: null }],
    [{ ...order, status: "COMPLETED" }, { ...order, id: "anulado", status: "CANCELLED" }],
  );
  expect(entries.map((entry) => entry.key)).toEqual(["order-o", "quote-p", "note-n"]);
  expect(entries[1].href).toBe("/presupuestos/p");
});

it("filtra por empresa y cliente y aplica el IVA guardado", async () => {
  db.quote.findMany.mockResolvedValue([0, 4, 21].map((taxRate) => ({
    taxRate, client: { name: "Demo" }, lines: [{ quantity: 1, unitPriceCents: 10000 }],
  })));
  const quotes = await listQuotes("demo", undefined, "cliente");
  expect(db.quote.findMany.mock.calls[0][0].where).toMatchObject({
    companyId: "demo", clientId: "cliente", client: { companyId: "demo" },
    AND: [
      { OR: [{ projectId: null }, { project: { companyId: "demo", client: { companyId: "demo" } } }] },
      { OR: [{ convertedWorkOrderId: null }, { convertedWorkOrder: { companyId: "demo" } }] },
    ],
  });
  expect(quotes.map((q) => q.totalCents)).toEqual([10000, 10400, 12100]);
});

it("incluye partes antiguos y excluye pendientes del importe", async () => {
  db.client.findFirst.mockResolvedValue({
    notesLog: [], projects: [], opportunities: [],
    workOrders: Array.from({ length: 17 }, (_, index) => ({
      status: index === 0 ? "PENDING" : "COMPLETED",
      lines: [{ quantity: 2, unitPriceCents: 100 }],
    })),
  });
  const result = await getClientDetail("demo", "cliente");
  const query = db.client.findFirst.mock.calls[0][0];
  expect(query.where).toEqual({ companyId: "demo", id: "cliente" });
  expect(query.select.opportunities.where).toEqual({ companyId: "demo", clientId: "cliente" });
  expect(query.select.workOrders.take).toBeUndefined();
  expect(query.select.notesLog.take).toBeUndefined();
  expect(result?.totals).toMatchObject({ workOrders: 17, completed: 16, revenueCents: 3200 });
});

vi.mock("@/lib/quotes/actions", () => ({ createQuote: vi.fn() }));

it("preselecciona el cliente de la ficha y muestra solo sus obras", () => {
  const render = (initialClientId: string) => renderToStaticMarkup(createElement(QuoteForm, {
    initialClientId,
    clients: [{ id: "a", name: "Primero" }, { id: "b", name: "Segundo" }],
    projects: [
      { id: "1", name: "Obra A", clientId: "a" },
      { id: "2", name: "Obra B", clientId: "b" },
    ],
  }));
  expect(render("b")).toContain("Obra B");
  expect(render("b")).not.toContain("Obra A");
  expect(render("desconocido")).toContain("Selecciona un cliente");
  expect(render("desconocido")).not.toContain("Obra A");
});
