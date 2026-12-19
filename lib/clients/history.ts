import type { QuoteListItem } from "@/lib/quotes/queries";
import { noteKindLabel } from "./domain";
import { stageLabels } from "./pipeline";
import type { ClientDetail, ClientNoteRow, ClientWorkOrder } from "./queries";

type Entry = {
  key: string;
  date: Date;
  label: string;
  body: string;
  author?: string | null;
  href?: string;
};

export function clientHistory(
  notes: ClientNoteRow[],
  quotes: (Pick<QuoteListItem, "id" | "sentAt" | "number" | "title"> &
    Partial<Pick<QuoteListItem, "status" | "decidedAt">>)[],
  orders: Pick<ClientWorkOrder, "id" | "completedAt" | "status" | "title">[],
  opportunities: ClientDetail["opportunities"] = [],
): Entry[] {
  const entries: Entry[] = notes.map((note) => ({
    key: "note-" + note.id,
    date: note.occurredAt,
    label: noteKindLabel(note.kind),
    body: note.body,
    author: note.authorName,
    href: note.quoteId ? "/presupuestos/" + note.quoteId + "#seguimiento" : undefined,
  }));

  for (const quote of quotes) {
    if (quote.decidedAt && (quote.status === "ACCEPTED" || quote.status === "REJECTED")) {
      entries.push({
        key: "decision-" + quote.id,
        date: quote.decidedAt,
        label: quote.status === "ACCEPTED" ? "Presupuesto aceptado" : "Presupuesto rechazado",
        body: quote.number + " · " + quote.title,
        href: "/presupuestos/" + quote.id,
      });
    }
    if (quote.sentAt) {
      entries.push({
        key: "quote-" + quote.id,
        date: quote.sentAt,
        label: "Presupuesto enviado",
        body: quote.number + " · " + quote.title,
        href: "/presupuestos/" + quote.id,
      });
    }
  }

  for (const deal of opportunities) {
    const href = "/clientes/comercial/embudo#oportunidad-" + deal.id;
    entries.push({
      key: "deal-" + deal.id, date: deal.createdAt, label: "Oportunidad creada", body: deal.title, href,
    });
    // Solo se conserva la última edición, no la fecha de cada transición.
    if (deal.version > 0) {
      entries.push({
        key: "update-" + deal.id, date: deal.updatedAt, label: "Última edición de la oportunidad",
        body: deal.title + " · " + stageLabels[deal.stage], href,
      });
    }
  }

  for (const order of orders) {
    if (order.status === "COMPLETED" && order.completedAt) {
      entries.push({
        key: "order-" + order.id,
        date: order.completedAt,
        label: "Parte completado",
        body: order.title,
        href: "/partes/" + order.id,
      });
    }
  }
  return entries.sort((a, b) => b.date.getTime() - a.date.getTime());
}
