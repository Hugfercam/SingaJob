import type { Metadata } from "next";
import Link from "next/link";

import { ClientAvatar } from "@/components/clients/client-avatar";
import { telLink } from "@/lib/domain/phone";
import { requireRole } from "@/lib/auth/guards";
import { getAttentionClients, getCrmSummary } from "@/lib/clients/crm";
import { countClientsByStatus, listClients } from "@/lib/clients/queries";
import { formatCents } from "@/lib/work-orders/money";
import {
  clientStatusLabel,
  clientTypeLabel,
  daysSince,
  attentionReason,
  clientStatusTone,
  isClientStatus,
} from "@/lib/clients/domain";
import {
  buttonClass,
  Card,
  controlClass,
  EmptyState,
  SectionTitle,
  Stat,
  StatusBadge,
} from "@/components/ui/primitives";
import { Role, type ClientStatus } from "@/lib/generated/prisma/client";

export const metadata: Metadata = {
  title: "Clientes",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const params = await searchParams;
  const term = typeof params.q === "string" ? params.q : "";
  const rawStatus = typeof params.estado === "string" ? params.estado : "";
  const status = isClientStatus(rawStatus) ? rawStatus : undefined;

  const [clients, counts, summary, attention] = await Promise.all([
    listClients(company.id, { term, status }),
    countClientsByStatus(company.id),
    getCrmSummary(company.id),
    getAttentionClients(company.id, 5),
  ]);

  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const now = new Date();

  function filterUrl(value?: ClientStatus) {
    const query = new URLSearchParams();
    if (term) query.set("q", term);
    if (value) query.set("estado", value);
    return query.size ? "/clientes?" + query : "/clientes";
  }

  return (
    <div className="@container flex flex-col gap-5 wrap-anywhere">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">
            Clientes
          </h1>
          <p className="text-sm text-ink-soft">
            {total} {total === 1 ? "cliente" : "clientes"} en cartera
            {term ? ` · búsqueda «${term}»` : ""}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/clientes/comercial" className={buttonClass({ variant: "secondary" })}>Panel comercial</Link>
          <Link href="/clientes/nuevo" className={buttonClass({ size: "md" })}>+ Nuevo cliente</Link>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 @2xl:grid-cols-[1fr_1fr_1fr_1.5fr]">
        <Stat label="Activos" value={summary.active} tone="active" />
        <Stat label="Potenciales" value={summary.potential} />
        <Stat
          label="Seguimientos"
          value={summary.overdueFollowUps}
          hint="para hoy o vencidos"
          tone={summary.overdueFollowUps > 0 ? "danger" : "neutral"}
        />
        <Card className="@container flex flex-col justify-center gap-1 px-2 py-3 @xl:px-4">
          <span className="text-xs font-semibold text-ink-soft">Partes completados</span>
          <span className="tabular text-base font-semibold text-brand @min-[8rem]:text-xl">{formatCents(summary.revenueThisMonthCents)}</span>
          <span className="text-xs text-ink-soft">Importe este mes</span>
        </Card>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 @3xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <aside className="min-w-0 rounded-card border border-line bg-surface p-panel shadow-card @3xl:col-start-2 @3xl:row-start-1">
          {attention.length > 0 ? (
            <section className="flex flex-col gap-2">
              <SectionTitle>Prioridades</SectionTitle>
              <ul className="flex flex-col gap-2">
                {attention.map((client) => (
                  <li key={client.id} className="flex items-center gap-2 border-t border-line">
                    <Link
                      href={`/clientes/${client.id}`}
                      className="tap flex min-w-0 flex-1 items-center py-3 hover:underline"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium text-ink">
                          {client.name}
                        </span>
                        <span className="text-xs text-warn">
                          {client.reason.label}
                        </span>
                      </span>
                    </Link>
                      {telLink(client.phone) ? (
                        <a
                          href={telLink(client.phone) ?? undefined}
                          aria-label={`Llamar a ${client.name}`}
                          className="tap inline-flex shrink-0 items-center rounded-lg border border-warn/40 px-2.5 py-1 text-xs font-semibold text-warn"
                        >
                          Llamar
                        </a>
                      ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : <p className="text-sm text-ink-soft">Sin seguimientos pendientes.</p>}
        </aside>
        <section className="flex min-w-0 flex-col gap-3">
          <SectionTitle>Cartera</SectionTitle>
          <form method="get" className="flex gap-2">
            {status && <input type="hidden" name="estado" value={status} />}
            <input
              name="q"
              type="search"
              defaultValue={term}
              placeholder="Nombre, teléfono, email, dirección o contacto"
              aria-label="Buscar clientes"
              className={controlClass + " min-w-0"}
            />
            <button type="submit" className={buttonClass({ variant: "secondary", className: "shrink-0" })}>
              Buscar
            </button>
          </form>

          <nav aria-label="Filtrar por estado" className="chips flex flex-wrap gap-1.5">
            <Link href={filterUrl()} className={chip(!status)} aria-current={status ? undefined : "page"}>
              Todos · {total}
            </Link>
            {(Object.keys(counts) as ClientStatus[]).map((value) => (
              <Link
                key={value}
                href={filterUrl(value)}
                className={chip(status === value)}
                aria-current={status === value ? "page" : undefined}
              >
                {clientStatusLabel(value)} · {counts[value]}
              </Link>
            ))}
          </nav>

          {(term || status) && <Link className="self-start text-sm text-brand underline" href="/clientes">Limpiar filtros</Link>}

          {clients.length === 0 ? (
            <EmptyState
              title={term || status ? "Ningún cliente coincide" : "Todavía no tienes clientes"}
              description={
                term || status
                  ? "Prueba con otro nombre o quita el filtro."
                  : "Crea el primero para poder asociarle obras, partes y presupuestos."
              }
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {clients.map((client) => {
                const warning = attentionReason(client, now)?.label;
                const days = daysSince(client.lastContactAt, now);

                return (
                  <li key={client.id}>
                    <Link href={`/clientes/${client.id}`} className="block">
                      <Card className="flex items-start gap-3 px-3 py-4 transition-colors hover:bg-brand-soft/30">
                        <ClientAvatar name={client.name} />
                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <span className="flex flex-wrap items-start justify-between gap-2">
                            <span className="font-semibold text-brand">{client.name}</span>
                            <StatusBadge tone={clientStatusTone(client.status)}>
                              {clientStatusLabel(client.status)}
                            </StatusBadge>
                          </span>

                          <span className="text-sm text-ink-soft">
                            {clientTypeLabel(client.type)}
                            {client.address ? ` · ${client.address}` : ""}
                          </span>

                          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                            <span>
                              {client.projectCount} {client.projectCount === 1 ? "obra" : "obras"}
                            </span>
                            <span>
                              {client.workOrderCount}{" "}
                              {client.workOrderCount === 1 ? "parte" : "partes"}
                            </span>
                            <span>
                              {days === null
                                ? "Sin contacto"
                                : days === 0
                                  ? "Hablado hoy"
                                  : `Hablado hace ${days} d`}
                            </span>
                          </span>

                          {warning ? (
                            <span className="text-xs font-semibold text-warn">{warning}</span>
                          ) : null}

                          {client.tags.length > 0 ? (
                            <span className="flex flex-wrap gap-1">
                              {client.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded bg-line/60 px-1.5 py-0.5 text-[11px] text-ink-soft"
                                >
                                  {tag}
                                </span>
                              ))}
                            </span>
                          ) : null}
                        </div>
                      </Card>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function chip(active: boolean) {
  return [
    "tap inline-flex shrink-0 items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
    active
      ? "border-brand bg-brand text-paper"
      : "border-line bg-surface text-ink-soft hover:bg-brand-soft/40",
  ].join(" ");
}
