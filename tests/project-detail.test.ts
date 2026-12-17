import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { QuoteForm } from "@/components/quotes/quote-form";
import { WorkOrderForm } from "@/components/work-orders/work-order-form";
import { getProjectDetail } from "@/lib/clients/project-detail";

const db = vi.hoisted(() => ({
  project: { findFirst: vi.fn() },
  quote: { findMany: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => db }));
vi.mock("@/lib/quotes/actions", () => ({ createQuote: vi.fn() }));
vi.mock("@/lib/work-orders/actions", () => ({ createWorkOrder: vi.fn() }));

beforeEach(() => vi.resetAllMocks());

it("no carga documentos de una obra ajena al cliente o empresa", async () => {
  db.project.findFirst.mockResolvedValue(null);
  expect(await getProjectDetail("demo", "a", "obra")).toBeNull();
  expect(db.project.findFirst.mock.calls[0][0].where).toMatchObject({
    companyId: "demo", clientId: "a", id: "obra",
  });
  expect(db.quote.findMany).not.toHaveBeenCalled();
});

it("separa partes y presupuestos, excluye cancelados del avance y ordena los hitos", async () => {
  const lines = [{ quantity: 2, unitPriceCents: 500 }];
  const client = { name: "Demo" };
  db.project.findFirst.mockResolvedValue({
    client, createdAt: new Date(1),
    workOrders: ["COMPLETED", "IN_PROGRESS", "PENDING", "CANCELLED"].map((status) => ({
      status, lines, createdAt: new Date(4), completedAt: status === "COMPLETED" ? new Date(5) : null,
    })),
  });
  db.quote.findMany.mockResolvedValue(["ACCEPTED", "DRAFT"].map((status) => ({
    status, client, lines, taxRate: 10, createdAt: new Date(2),
    decidedAt: status === "ACCEPTED" ? new Date(3) : null,
  })));
  const data = await getProjectDetail("demo", "a", "obra");
  expect(db.quote.findMany.mock.calls[0][0].where).toMatchObject({
    companyId: "demo", clientId: "a", projectId: "obra",
  });
  expect(data).toMatchObject({ count: 3, completedCount: 1, completedCents: 1000, acceptedCents: 1100 });
  expect(data?.events[0].label).toBe("Parte completado");
  expect(data?.events.at(-1)?.label).toBe("Alta de la obra");
  expect(data?.events.filter((e) => e.label === "Presupuesto aceptado")).toHaveLength(1);
});

it("preselecciona la obra solo cuando corresponde al cliente en ambos formularios", () => {
  for (const initialProjectId of ["uno", "otro"]) {
    const props = {
      clients: [{ id: "a", name: "Demo" }], initialClientId: "a", initialProjectId,
      projects: [
        { id: "uno", name: "Local", clientId: "a" },
        { id: "otro", name: "Ajena", clientId: "b" },
      ],
    };
    for (const form of [
      createElement(QuoteForm, props),
      createElement(WorkOrderForm, { ...props, users: [], templates: [] }),
    ]) {
      const html = renderToStaticMarkup(form);
      expect(html).not.toContain("Ajena");
      expect(html.includes('value="uno" selected')).toBe(initialProjectId === "uno");
    }
  }
});
