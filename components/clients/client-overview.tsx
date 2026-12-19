import Link from "next/link";
import { Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { stageLabels } from "@/lib/clients/pipeline";
import type { ClientProfile } from "@/lib/clients/profile";
import type { ClientDetail } from "@/lib/clients/queries";
import { formatCents } from "@/lib/work-orders/money";

export function ClientOverview({ profile, totals }: {
  profile: ClientProfile;
  totals: ClientDetail["totals"];
}) {
  const { counts, acceptance, decided, open, openCents, years } = profile;
  const unknown = open.filter(d => d.cents === null).length;
  return (
    <section aria-label="Resumen económico del cliente" className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <div className="grid gap-4 bg-brand p-panel text-paper @2xl:grid-cols-3 @2xl:p-6">
        <div>
          <h2 className="text-sm font-semibold text-accent-light">Trabajo completado</h2>
          <p className="tabular my-1 font-display text-2xl font-bold @4xl:text-3xl">{formatCents(totals.revenueCents)}</p>
          <a href="#trabajos" className="text-sm underline underline-offset-4">{totals.completed} de {totals.workOrders} partes · {totals.projects} {totals.projects === 1 ? "obra" : "obras"}</a>
        </div>
        <div className="grid gap-3 border-t border-paper/30 pt-4 @min-[20rem]:grid-cols-2 @2xl:col-span-2 @2xl:border-t-0 @2xl:pt-0">
          <div className="@2xl:border-l @2xl:border-paper/30 @2xl:pl-5">
            <h2 className="text-sm font-semibold text-accent-light">Valor en curso</h2>
            <p className="tabular my-1 font-display text-xl font-bold @xl:text-2xl @4xl:text-3xl">{open.length && unknown === open.length ? "Sin estimar" : formatCents(openCents)}</p>
            <a href="#oportunidades" className="text-sm underline underline-offset-4">
              {open.length} {open.length === 1 ? "oportunidad" : "oportunidades"}{unknown > 0 && ` · ${unknown} sin estimar`}
            </a>
          </div>
          <div className="border-t border-paper/30 pt-3 @min-[20rem]:border-t-0 @min-[20rem]:border-l @min-[20rem]:pt-0 @min-[20rem]:pl-3 @2xl:pl-5">
            <h2 className="text-sm font-semibold text-accent-light">Aceptación</h2>
            <p className="tabular my-1 font-display text-xl font-bold @xl:text-2xl @4xl:text-3xl">{acceptance === null ? "—" : acceptance + " %"}</p>
            <p className="text-sm">{decided ? `${counts.ACCEPTED} de ${decided} con respuesta` : "Sin decisiones"}</p>
          </div>
        </div>
      </div>
      <div className="p-panel">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <a href="#presupuestos" className="font-semibold text-brand hover:underline">Presupuestos con IVA ↓</a>
          <span className="text-xs text-ink-soft">{counts.DRAFT} en borrador · {counts.EXPIRED} fuera de plazo</span>
        </div>
        <dl className="grid gap-3 @xl:grid-cols-3">
          {[
            { label: "Enviados vigentes", count: counts.SENT, cents: profile.totals.pending, tone: "bg-brand" },
            { label: "Aceptados", count: counts.ACCEPTED, cents: profile.totals.accepted, tone: "bg-ok" },
            { label: "Rechazados", count: counts.REJECTED, cents: profile.rejected, tone: "bg-danger" },
          ].map(row => (
            <div key={row.label} className="flex flex-wrap items-center justify-between gap-1 @xl:block">
              <dt className="flex items-center gap-2 text-sm text-ink-soft">
                <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${row.tone}`} />
                {row.label} · {row.count}
              </dt>
              <dd className="tabular font-semibold text-brand @xl:mt-1 @xl:pl-4 @xl:text-lg">{formatCents(row.cents)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-ink-soft">Un mismo trabajo puede aparecer en varias cifras. Los partes reflejan trabajo realizado y no acreditan el cobro.</p>
        {!!years.length && (
          <details className="mt-3 border-t border-line">
            <summary className="tap cursor-pointer pt-3 text-sm font-semibold text-brand">Partes completados por año</summary>
            <ul className="divide-y divide-line">
              {years.map(([year, row]) => (
                <li key={year} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                  <span>{year} · {row.count} {row.count === 1 ? "parte" : "partes"}</span>
                  <strong className="tabular">{formatCents(row.cents)}</strong>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}

export function ClientOpportunities({ profile }: { profile: ClientProfile }) {
  const { open, pending, ready } = profile;
  const next = [...ready, ...pending];
  return (
    <div id="oportunidades" className="scroll-mt-32">
      <Card as="section" className="p-panel">
        <SectionTitle action={<Link className="tap inline-flex items-center text-sm font-semibold text-brand underline" href="/clientes/comercial/embudo">Ver embudo</Link>}>
          Oportunidades abiertas · {open.length}
        </SectionTitle>
        {!open.length && <p className="mt-2 text-sm text-ink-soft">Sin oportunidades abiertas para este cliente.</p>}
        <ul className="divide-y divide-line">
          {open.map(d => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <Link className="font-semibold text-brand hover:underline" href={`/clientes/comercial/embudo#oportunidad-${d.id}`}>{d.title} ↗</Link>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <StatusBadge tone="active">{stageLabels[d.stage]}</StatusBadge>
                  {d.quote && <Link className="text-sm text-accent-ink underline" href={`/presupuestos/${d.quote.id}`}>{d.quote.number}</Link>}
                </div>
              </div>
              <span className="tabular text-sm font-semibold">{d.cents === null ? "Sin estimar" : formatCents(d.cents)}</span>
            </li>
          ))}
        </ul>
        {!!next.length && (
          <div className="mt-3 border-t border-line pt-3">
            <h3 className="text-sm font-semibold text-ink-soft">Próximas acciones</h3>
            {next.slice(0, 3).map(q => (
              <Link key={q.id} className="tap flex items-center justify-between gap-2 py-2 text-sm font-medium text-brand hover:underline" href={`/presupuestos/${q.id}`}>
                <span>{q.status === "ACCEPTED" ? "Preparar parte" : "Consultar respuesta"} · {q.number} · {q.title}</span>
                <span aria-hidden="true">→</span>
              </Link>
            ))}
            {next.length > 3 && <a className="text-sm text-brand underline" href="#presupuestos">Ver todos los presupuestos</a>}
          </div>
        )}
      </Card>
    </div>
  );
}
