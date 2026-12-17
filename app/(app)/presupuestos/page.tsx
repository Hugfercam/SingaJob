import type { Metadata } from "next";
import Link from "next/link";

import { buttonClass, controlClass, EmptyState, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { normalizeSearchTerm } from "@/lib/domain/search";
import { Role, type QuoteStatus } from "@/lib/generated/prisma/client";
import { isQuoteStatus, quoteStatusLabel, quoteStatusTone, QUOTE_STATUSES } from "@/lib/quotes/domain";
import { displayStatus, quoteOverview } from "@/lib/quotes/overview";
import { listQuotes } from "@/lib/quotes/queries";
import { formatCents } from "@/lib/work-orders/money";

export const metadata: Metadata = { title: "Presupuestos" };
export const instant = false;

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" });

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; q?: string; pagina?: string }>;
}) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const params = await searchParams;
  const status = typeof params.estado === "string" && isQuoteStatus(params.estado) ? params.estado : undefined;
  const term = normalizeSearchTerm(typeof params.q === "string" ? params.q : "");
  const overview = quoteOverview(await listQuotes(company.id), { term, status, page: Number(params.pagina) });
  const { counts, totals, pending, ready, rows, current, pages } = overview;

  function url(state?: QuoteStatus, page = 1) {
    const query = new URLSearchParams();
    if (term) query.set("q", term);
    if (state) query.set("estado", state);
    if (page > 1) query.set("pagina", String(page));
    return query.size ? "/presupuestos?" + query : "/presupuestos";
  }

  return (
    <div className="@container flex flex-col gap-5 wrap-anywhere">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">Presupuestos</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {term ? `Resumen de «${term}»` : "Todo el historial"} · Importes con IVA
          </p>
        </div>
        <Link href="/presupuestos/nuevo" className={buttonClass({ size: "md" })}>+ Nuevo presupuesto</Link>
      </header>

      <section aria-label="Resumen comercial" className="grid grid-cols-2 gap-3 @3xl:grid-cols-3">
        <Link href={url()} className="col-span-2 flex flex-col justify-between gap-2 rounded-card bg-brand p-panel text-paper shadow-card hover:bg-brand/95 @3xl:col-span-1">
          <span className="text-sm font-medium">Total presupuestado</span>
          <strong className="tabular text-3xl font-semibold">{formatCents(totals.all)}</strong>
          <span className="text-xs">{overview.count} en total · Incluye borradores</span>
        </Link>
        <Link href={url("SENT")} className="flex flex-col justify-between gap-2 rounded-card border border-line bg-surface p-3 shadow-card hover:border-brand @xl:p-panel">
          <span className="text-sm font-medium text-ink-soft">Pendiente de respuesta</span>
          <strong className="tabular text-xl font-semibold text-brand @xl:text-2xl">{formatCents(totals.pending)}</strong>
          <span className="text-xs text-ink-soft">{counts.SENT} en espera · Sin caducados</span>
        </Link>
        <Link href={url("ACCEPTED")} className="flex flex-col justify-between gap-2 rounded-card border border-line bg-accent-soft p-3 shadow-card hover:border-brand @xl:p-panel">
          <span className="text-sm font-medium text-accent-ink">Aceptado por clientes</span>
          <strong className="tabular text-xl font-semibold text-brand @xl:text-2xl">{formatCents(totals.accepted)}</strong>
          <span className="text-xs text-accent-ink">{formatCents(totals.converted)} ya en partes</span>
        </Link>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 @3xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section className="flex min-w-0 flex-col gap-3">
          {(pending.length > 0 || ready.length > 0) && (
            <a href="#seguimiento" className="tap flex items-center justify-between rounded-control border border-line bg-surface px-3 text-sm font-medium text-brand @3xl:hidden">
              Seguimiento comercial ({ready.length + pending.length}) <span aria-hidden="true">↓</span>
            </a>
          )}
          <form method="get" className="flex gap-2">
            {status && <input type="hidden" name="estado" value={status} />}
            <input key={term} type="search" name="q" maxLength={80} defaultValue={term}
              placeholder="Cliente, obra, título o número" aria-label="Buscar presupuestos"
              className={controlClass + " min-w-0"} />
            <button type="submit" className={buttonClass({ variant: "secondary", className: "shrink-0" })}>Buscar</button>
          </form>
          <nav aria-label="Filtrar por estado" className="chips flex flex-wrap gap-1.5">
            {[undefined, ...QUOTE_STATUSES].map((state) => (
              <Link key={state ?? "all"} href={url(state)} aria-current={status === state ? "page" : undefined}
                className={`tap inline-flex shrink-0 items-center rounded-lg border px-3 py-1 text-xs font-semibold ${status === state ? "border-brand bg-brand text-paper" : "border-line bg-surface text-ink-soft hover:border-brand"}`}>
                {state ? quoteStatusLabel(state) : "Todos"} · {state ? counts[state] : overview.count}
              </Link>
            ))}
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
            <p>{overview.matches} {overview.matches === 1 ? "resultado" : "resultados"} · {formatCents(overview.amount)}</p>
            {(term || status) && <Link href="/presupuestos" className="text-brand underline">Limpiar filtros</Link>}
          </div>
          {!rows.length && (
            <EmptyState title={term || status ? "Sin coincidencias" : "Todavía no hay presupuestos"}
              description={term || status ? "Prueba con otro término o cambia el estado." : "Crea un borrador para añadir materiales y mano de obra."} />
          )}
          <ul className="grid grid-cols-1 gap-2">
            {rows.map((quote) => {
              const state = displayStatus(quote);
              return (
                <li key={quote.id}>
                  <Link href={`/presupuestos/${quote.id}`} className="group flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-panel shadow-card hover:border-brand/50">
                    <div className="min-w-0 flex-[1_1_13rem]">
                      <p className="text-xs font-medium text-ink-soft">{quote.number} · {date.format(quote.createdAt)}</p>
                      <h2 className="my-1 font-semibold text-brand group-hover:underline">{quote.title}</h2>
                      <p className="text-sm text-ink-soft">{quote.clientName}{quote.projectName && " · " + quote.projectName}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 @xl:flex-col @xl:items-end">
                      <strong className="tabular text-lg font-semibold text-brand">{formatCents(quote.totalCents)}</strong>
                      <StatusBadge tone={state === "EXPIRED" ? "danger" : quoteStatusTone(state)}>{quoteStatusLabel(state)}</StatusBadge>
                      <span className="text-xs text-ink-soft">
                        {quote.convertedWorkOrderId ? "Convertido en parte" : quote.validUntil
                          ? "Validez hasta " + date.format(quote.validUntil) : "Sin fecha de validez"}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          {pages > 1 && (
            <nav aria-label="Páginas" className="flex flex-wrap items-center justify-between gap-2 text-sm text-brand">
              {current > 1 && <Link className="tap content-center underline" href={url(status, current - 1)}>‹ Anterior</Link>}
              <span>Página {current} de {pages}</span>
              {current < pages && <Link className="tap content-center underline" href={url(status, current + 1)}>Siguiente ›</Link>}
            </nav>
          )}
        </section>

        <aside id="seguimiento" className="min-w-0 scroll-mt-28 rounded-card border border-line bg-surface p-panel shadow-card">
          <SectionTitle>Seguimiento comercial</SectionTitle>
          {!ready.length && !pending.length && <p className="mt-3 text-sm text-ink-soft">Sin respuestas ni conversiones pendientes.</p>}
          {[
            { label: "Para convertir en parte", items: ready, state: "ACCEPTED" as const },
            { label: "En espera de respuesta", items: pending, state: "SENT" as const },
          ].map(({ label, items, state }) => items.length > 0 && (
            <section key={state} className="mt-5">
              <h3 className="text-sm font-semibold text-accent-ink">{label} ({items.length})</h3>
              <ul className="mt-1 divide-y divide-line">
                {items.slice(0, 3).map((item) => (
                  <li key={item.id}>
                    <Link href={`/presupuestos/${item.id}`} className="group block py-3">
                      <p className="text-sm font-semibold text-brand group-hover:underline">{item.clientName}</p>
                      <p className="mt-0.5 text-sm">{item.title}</p>
                      <p className="mt-1 text-xs text-ink-soft">{item.number} · {formatCents(item.totalCents)}</p>
                      {state === "SENT" && item.validUntil && <p className="mt-1 text-xs font-medium text-warn">Vence el {date.format(item.validUntil)}</p>}
                    </Link>
                  </li>
                ))}
              </ul>
              {items.length > 3 && <Link href={url(state)} className="text-sm text-brand underline">{state === "SENT" ? "Ver enviados" : "Ver aceptados"}</Link>}
            </section>
          ))}
        </aside>
      </div>
    </div>
  );
}
