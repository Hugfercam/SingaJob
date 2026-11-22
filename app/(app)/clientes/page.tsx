import type { Metadata } from "next";
import Link from "next/link";

import { requireRole } from "@/lib/auth/guards";
import { getAttentionClients, getCrmSummary } from "@/lib/clients/crm";
import { countClientsByStatus, listClients } from "@/lib/clients/queries";
import { formatCents } from "@/lib/work-orders/money";
import {
  clientStatusLabel,
  clientTypeLabel,
  daysSince,
  followUpLabel,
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

const STATUS_TONE: Record<ClientStatus, "neutral" | "active" | "done" | "danger"> = {
  POTENTIAL: "neutral",
  ACTIVE: "active",
  INACTIVE: "neutral",
  LOST: "danger",
};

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

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl leading-tight font-semibold text-ink">
          Clientes
        </h1>
        <p className="text-sm text-ink-soft">
          {total} {total === 1 ? "cliente" : "clientes"} en cartera
          {term ? ` · búsqueda «${term}»` : ""}.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Activos" value={summary.active} tone="active" />
        <Stat label="Potenciales" value={summary.potential} />
        <Stat
          label="Seguimientos"
          value={summary.overdueFollowUps}
          hint="vencidos"
          tone={summary.overdueFollowUps > 0 ? "danger" : "neutral"}
        />
        <Stat
          label="Facturado"
          value={formatCents(summary.revenueThisMonthCents)}
          hint="este mes"
          tone="done"
        />
      </section>

      {attention.length > 0 ? (
        <section className="flex flex-col gap-2">
          <SectionTitle>Requiere tu atención</SectionTitle>
          <ul className="flex flex-col gap-2">
            {attention.map((client) => (
              <li key={client.id}>
                <Link
                  href={`/clientes/${client.id}`}
                  className="tap flex items-center justify-between gap-3 rounded-card border border-warn/25 bg-warn/5 px-4 py-2.5 transition-colors hover:bg-warn/10"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium text-ink">
                      {client.name}
                    </span>
                    <span className="truncate text-xs text-warn">
                      {client.reason.label}
                    </span>
                  </span>
                  {client.phone ? (
                    <a
                      href={`tel:${client.phone.replace(/\s+/g, "")}`}
                      className="shrink-0 rounded-lg border border-warn/40 px-2.5 py-1 text-xs font-semibold text-warn"
                    >
                      Llamar
                    </a>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <form method="get" className="flex gap-2">
        <input
          name="q"
          type="search"
          defaultValue={term}
          placeholder="Nombre, teléfono, email, dirección o contacto"
          aria-label="Buscar clientes"
          className={controlClass}
        />
        <button type="submit" className={buttonClass({ variant: "secondary" })}>
          Buscar
        </button>
      </form>

      <nav aria-label="Filtrar por estado" className="chips -mx-1 flex flex-wrap gap-1.5 px-1">
        <Link href="/clientes" className={chip(!status)} aria-current={status ? undefined : "page"}>
          Todos · {total}
        </Link>
        {(Object.keys(counts) as ClientStatus[]).map((value) => (
          <Link
            key={value}
            href={`/clientes?estado=${value}`}
            className={chip(status === value)}
            aria-current={status === value ? "page" : undefined}
          >
            {clientStatusLabel(value)} · {counts[value]}
          </Link>
        ))}
      </nav>

      <Link href="/clientes/nuevo" className={buttonClass({ size: "lg", className: "w-full" })}>
        Nuevo cliente
      </Link>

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
            const warning = followUpLabel(client, now);
            const days = daysSince(client.lastContactAt, now);

            return (
              <li key={client.id}>
                <Link href={`/clientes/${client.id}`} className="block">
                  <Card className="flex flex-col gap-1.5 px-4 py-3 transition-colors hover:bg-brand-soft/30">
                    <span className="flex items-start justify-between gap-3">
                      <span className="font-medium text-ink">{client.name}</span>
                      <StatusBadge tone={STATUS_TONE[client.status]}>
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
                  </Card>
                </Link>
              </li>
            );
          })}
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
