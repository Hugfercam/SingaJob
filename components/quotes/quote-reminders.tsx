import Link from "next/link";
import { Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { reasons } from "@/lib/quotes/follow-up";
import type { QuoteReminder } from "@/lib/quotes/reminders";

export function QuoteReminders({ rows }: { rows: QuoteReminder[] }) {
  if (!rows.length) return null;
  const items = Object.entries(reasons).flatMap(([reason, name]) =>
    rows.filter(row => row.reason === reason).map(row => (
      <li key={row.id}>
        <Link href={`/presupuestos/${row.id}#seguimiento`}
          className="group flex flex-wrap items-center justify-between gap-2 py-3">
          <div className="min-w-0 flex-1 basis-52">
            <p className="font-semibold text-brand group-hover:underline">{row.client}</p>
            <p className="text-sm text-ink-soft">{row.number} · {row.title}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={row.reason === "expiring" ? "danger" : "active"}>{name}</StatusBadge>
            <span className="text-sm font-medium">{row.label}</span>
            <span className="text-brand" aria-hidden="true">→</span>
          </div>
        </Link>
      </li>
    )),
  );
  return (
    <Card as="section" className="min-w-0 p-panel">
      <SectionTitle>Presupuestos para revisar hoy · {items.length}</SectionTitle>
      <p className="mt-1 text-sm text-ink-soft">Abre un presupuesto para preparar un mensaje o registrar el contacto.</p>
      <ul className="mt-2 divide-y divide-line">{items.slice(0, 3)}</ul>
      {items.length > 3 && <details>
        <summary className="tap cursor-pointer py-3 font-semibold text-brand">Ver {items.length - 3} más</summary>
        <ul className="divide-y divide-line">{items.slice(3)}</ul>
      </details>}
    </Card>
  );
}
