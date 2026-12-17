import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { listQuotes } from "@/lib/quotes/queries";
import { lineTotalCents } from "@/lib/work-orders/money";

export async function getProjectDetail(companyId: string, clientId: string, projectId: string) {
  const scope = tenantScope(companyId);
  const project = await getPrisma().project.findFirst({
    where: { ...scope, id: projectId, clientId, client: scope },
    select: {
      id: true, name: true, status: true, address: true, createdAt: true,
      client: { select: { name: true } },
      workOrders: {
        where: { ...scope, clientId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true, title: true, status: true,
          createdAt: true, startedAt: true, completedAt: true,
          assignedTo: { select: { name: true } },
          lines: { where: scope, select: { quantity: true, unitPriceCents: true } },
          attachments: { where: scope, select: { id: true, kind: true } },
        },
      },
    },
  });
  if (!project) return null;

  const quotes = await listQuotes(companyId, undefined, clientId, projectId);
  const orders = project.workOrders.map(({ lines, ...order }) => ({
    ...order,
    totalCents: lines.reduce((sum, line) => sum + lineTotalCents(line.quantity, line.unitPriceCents), 0),
  }));
  const completed = orders.filter((order) => order.status === "COMPLETED");
  const count = orders.filter((order) => order.status !== "CANCELLED").length;
  const accepted = quotes.filter((quote) => quote.status === "ACCEPTED");

  const events = [
    { date: project.createdAt, label: "Alta de la obra", title: project.name, href: "" },
  ];
  for (const order of orders) {
    const item = { title: order.title, href: "/partes/" + order.id };
    events.push({ ...item, date: order.createdAt, label: "Parte creado" });
    if (order.startedAt) events.push({ ...item, date: order.startedAt, label: "Parte iniciado" });
    if (order.completedAt && order.status === "COMPLETED") {
      events.push({ ...item, date: order.completedAt, label: "Parte completado" });
    }
  }
  for (const quote of quotes) {
    const item = { title: quote.number + " · " + quote.title, href: "/presupuestos/" + quote.id };
    events.push({ ...item, date: quote.createdAt, label: "Presupuesto creado" });
    if (quote.sentAt) events.push({ ...item, date: quote.sentAt, label: "Presupuesto enviado" });
    if (quote.decidedAt && (quote.status === "ACCEPTED" || quote.status === "REJECTED")) {
      events.push({
        ...item, date: quote.decidedAt,
        label: quote.status === "ACCEPTED" ? "Presupuesto aceptado" : "Presupuesto rechazado",
      });
    }
  }
  return {
    project: { id: project.id, name: project.name, address: project.address, status: project.status,
      clientName: project.client.name, createdAt: project.createdAt },
    orders, quotes,
    events: events.sort((a, b) => b.date.getTime() - a.date.getTime()),
    count,
    completedCount: completed.length,
    completedCents: completed.reduce((sum, order) => sum + order.totalCents, 0),
    acceptedCents: accepted.reduce((sum, quote) => sum + quote.totalCents, 0),
    acceptedCount: accepted.length,
  };
}
