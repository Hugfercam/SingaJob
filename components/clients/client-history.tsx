import Link from "next/link";
import { ClientNoteForm } from "./client-note-form";
import { Card, buttonClass } from "@/components/ui/primitives";
import type { clientHistory } from "@/lib/clients/history";

const dateTime = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid",
});

export function ClientHistory({ clientId, entries }: {
  clientId: string;
  entries: ReturnType<typeof clientHistory>;
}) {
  const rows = entries.map((entry) => (
    <li key={entry.key} className="relative ml-1 border-l border-line pb-5 pl-5 last:pb-0">
      <span className="absolute top-1.5 -left-1.5 size-3 rounded-full bg-accent-ink ring-4 ring-surface" />
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-semibold text-brand">{entry.label}</h3>
        <time dateTime={entry.date.toISOString()} className="text-xs text-ink-soft">
          {dateTime.format(entry.date)}
        </time>
      </div>
      {entry.href ? (
        <Link href={entry.href} className="text-sm text-accent-ink underline underline-offset-4">{entry.body}</Link>
      ) : (
        <p className="text-sm whitespace-pre-line">{entry.body}</p>
      )}
      {entry.author && <p className="mt-1 text-xs text-ink-soft">{entry.author}</p>}
    </li>
  ));
  return (
    <Card as="section" className="p-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="pt-1 font-display text-2xl font-semibold text-brand">Historial</h2>
        <details className="group open:w-full">
          <summary className={buttonClass({ variant: "secondary", size: "sm", className: "cursor-pointer list-none" })}>
            <span className="group-open:hidden">+ Registrar</span>
            <span className="hidden group-open:inline">Cerrar formulario</span>
          </summary>
          <div className="mt-3"><ClientNoteForm clientId={clientId} /></div>
        </details>
      </div>
      {rows.length ? (
        <ol className="mt-5">{rows.slice(0, 5)}</ol>
      ) : (
        <p className="mt-3 text-sm text-ink-soft">Anota la primera llamada, visita o conversación.</p>
      )}
      {rows.length > 5 && (
        <details className="mt-4">
          <summary className="tap cursor-pointer text-sm font-medium text-brand">Actividad anterior ({rows.length - 5})</summary>
          <ol>{rows.slice(5)}</ol>
        </details>
      )}
    </Card>
  );
}
