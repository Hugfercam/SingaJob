import type { Metadata } from "next";
import Link from "next/link";

import { requireRole } from "@/lib/auth/guards";
import { countClientsByStatus, listClients } from "@/lib/clients/queries";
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

  const [clients, counts] = await Promise.all([
    listClients(company.id, { term, status }),
    countClientsByStatus(company.id),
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
