import type { Metadata } from "next";
import Link from "next/link";

import { requireRole } from "@/lib/auth/guards";
import { isQuoteStatus, quoteStatusLabel, quoteStatusTone, QUOTE_STATUSES } from "@/lib/quotes/domain";
import { listQuotes } from "@/lib/quotes/queries";
import { Role } from "@/lib/generated/prisma/client";
import {
  buttonClass,
  Card,
  EmptyState,
  StatusBadge,
} from "@/components/ui/primitives";
import { formatCents } from "@/lib/work-orders/money";

export const metadata: Metadata = {
  title: "Presupuestos",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const params = await searchParams;
  const raw = typeof params.estado === "string" ? params.estado : "";
  const status = isQuoteStatus(raw) ? raw : undefined;

  const quotes = await listQuotes(company.id, status);
  const total = quotes.reduce((sum, quote) => sum + quote.totalCents, 0);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl leading-tight font-semibold text-ink">
          Presupuestos
        </h1>
        <p className="text-sm text-ink-soft">
          {quotes.length} {quotes.length === 1 ? "presupuesto" : "presupuestos"}
          {status ? ` · ${quoteStatusLabel(status).toLowerCase()}` : ""} ·{" "}
          {formatCents(total)}
        </p>
      </header>

      <Link href="/presupuestos/nuevo" className={buttonClass({ size: "lg", className: "w-full" })}>
        Nuevo presupuesto
      </Link>

      <nav aria-label="Filtrar por estado" className="chips -mx-1 flex flex-wrap gap-1.5 px-1">
        <Link href="/presupuestos" className={chip(!status)}>
          Todos
        </Link>
        {QUOTE_STATUSES.map((value) => (
          <Link
            key={value}
            href={`/presupuestos?estado=${value}`}
            className={chip(status === value)}
          >
            {quoteStatusLabel(value)}
          </Link>
        ))}
      </nav>

      {quotes.length === 0 ? (
        <EmptyState
          title={status ? "No hay presupuestos con ese estado" : "Todavía no hay presupuestos"}
          description="Crea el primero: se hace con las mismas líneas que un parte y luego se convierte en trabajo."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {quotes.map((quote) => (
            <li key={quote.id}>
              <Link href={`/presupuestos/${quote.id}`} className="block">
                <Card className="flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-brand-soft/30">
                  <span className="flex items-start justify-between gap-3">
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium text-ink">
                        {quote.title}
                      </span>
                      <span className="text-xs text-ink-soft">
                        {quote.number} · {quote.clientName}
                      </span>
                    </span>
                    <StatusBadge tone={quote.expired ? "danger" : quoteStatusTone(quote.status)}>
                      {quote.expired ? "Caducado" : quoteStatusLabel(quote.status)}
                    </StatusBadge>
                  </span>
                  <span className="tabular flex items-baseline justify-between text-sm">
                    <span className="text-xs text-ink-soft">
                      {quote.validUntil
                        ? `Válido hasta ${dateFormat.format(quote.validUntil)}`
                        : "Sin fecha de validez"}
                    </span>
                    <span className="font-semibold text-ink">
                      {formatCents(quote.totalCents)}
                    </span>
                  </span>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function chip(active: boolean) {
  return [
    "tap inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
    active
      ? "border-brand bg-brand text-paper"
      : "border-line bg-surface text-ink-soft hover:bg-brand-soft/40",
  ].join(" ");
}
