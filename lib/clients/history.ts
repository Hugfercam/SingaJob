import type { QuoteListItem } from "@/lib/quotes/queries";
import { noteKindLabel } from "./domain";
import type { ClientNoteRow, ClientWorkOrder } from "./queries";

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
  quotes: Pick<QuoteListItem, "id" | "sentAt" | "number" | "title">[],
  orders: Pick<ClientWorkOrder, "id" | "completedAt" | "status" | "title">[],
): Entry[] {
  const entries: Entry[] = notes.map((note) => ({
    key: "note-" + note.id,
    date: note.occurredAt,
    label: noteKindLabel(note.kind),
    body: note.body,
    author: note.authorName,
  }));

  for (const quote of quotes) {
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
