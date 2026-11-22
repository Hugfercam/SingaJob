import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ClientNoteForm } from "@/components/clients/client-note-form";
import { ProjectForm } from "@/components/clients/project-form";
import { ProjectStatusForm } from "@/components/clients/project-status-form";
import { buttonClass, Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { setClientStatus } from "@/lib/clients/actions";
import {
  CLIENT_STATUSES,
  clientStatusLabel,
  clientTypeLabel,
  daysSince,
  followUpLabel,
  noteKindLabel,
  whatsappLink,
} from "@/lib/clients/domain";
import { getClientDetail } from "@/lib/clients/queries";
import { workOrderStatusLabel } from "@/lib/domain/work-orders";
import { Role, type ClientStatus, type WorkOrderStatus } from "@/lib/generated/prisma/client";
import { formatCents } from "@/lib/work-orders/money";

export const metadata: Metadata = {
  title: "Cliente",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const STATUS_TONE: Record<ClientStatus, "neutral" | "active" | "done" | "danger"> = {
  POTENTIAL: "neutral",
  ACTIVE: "active",
  INACTIVE: "neutral",
  LOST: "danger",
};

const WORK_ORDER_TONE: Record<WorkOrderStatus, "neutral" | "active" | "done" | "danger"> = {
  PENDING: "neutral",
  IN_PROGRESS: "active",
  COMPLETED: "done",
  CANCELLED: "danger",
};

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const { id } = await params;
  const client = await getClientDetail(company.id, id);

  if (!client) {
    notFound();
  }

  const now = new Date();
  const warning = followUpLabel(client, now);
  const days = daysSince(client.lastContactAt, now);
  const wa = whatsappLink(client.contactPhone ?? client.phone);

  return (
    <>
      <header className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-display text-2xl leading-tight font-semibold text-ink">
            {client.name}
          </h1>
          <StatusBadge tone={STATUS_TONE[client.status]}>
            {clientStatusLabel(client.status)}
          </StatusBadge>
        </div>

        <p className="text-sm text-ink-soft">
          {clientTypeLabel(client.type)}
          {client.address ? ` · ${client.address}` : ""}
        </p>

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

        {warning ? (
          <p className="rounded-control bg-warn/10 px-3 py-2 text-sm font-medium text-warn">
            {warning}
          </p>
        ) : null}
      </header>

      <div className="grid grid-cols-3 gap-2">
        <div className="flex flex-col rounded-card border border-line bg-surface px-3 py-2">
          <span className="text-[11px] font-semibold tracking-wider text-ink-soft uppercase">
            Obras
          </span>
          <span className="tabular text-2xl font-semibold text-ink">
            {client.totals.projects}
          </span>
        </div>
        <div className="flex flex-col rounded-card border border-line bg-surface px-3 py-2">
          <span className="text-[11px] font-semibold tracking-wider text-ink-soft uppercase">
            Partes
          </span>
          <span className="tabular text-2xl font-semibold text-ink">
            {client.totals.workOrders}
          </span>
        </div>
        <div className="flex flex-col rounded-card border border-brand/20 bg-brand-soft/40 px-3 py-2">
          <span className="text-[11px] font-semibold tracking-wider text-ink-soft uppercase">
            Facturado
          </span>
          <span className="tabular text-lg font-semibold text-ink">
            {formatCents(client.totals.revenueCents)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {client.phone ? (
          <a
            href={`tel:${client.phone.replace(/\s+/g, "")}`}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            Llamar
          </a>
        ) : null}
        {client.email ? (
          <a
            href={`mailto:${client.email}`}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            Escribir
          </a>
        ) : null}
        {wa ? (
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            WhatsApp
          </a>
        ) : null}
        <Link
          href={`/clientes/${client.id}/editar`}
          className={buttonClass({ variant: "ghost", size: "sm" })}
        >
          Editar
        </Link>
      </div>

      <Card className="flex flex-col divide-y divide-line text-sm">
        {[
          { label: "Teléfono", value: client.phone },
          { label: "Email", value: client.email },
          { label: "NIF", value: client.nif },
          { label: "Origen", value: client.source },
          {
            label: "Contacto",
            value: client.contactName
              ? `${client.contactName}${client.contactRole ? ` (${client.contactRole})` : ""}`
              : null,
          },
          { label: "Tel. contacto", value: client.contactPhone },
          { label: "Responsable", value: client.ownerName },
          {
            label: "Último contacto",
            value:
              client.lastContactAt === null
                ? "Nunca"
                : days === 0
                  ? "Hoy"
                  : `Hace ${days} días`,
          },
          {
            label: "Seguimiento",
            value: client.nextFollowUpAt
              ? dateFormat.format(client.nextFollowUpAt)
              : "Sin fecha",
          },
        ]
          .filter((row) => row.value)
          .map((row) => (
            <div
              key={row.label}
              className="flex items-baseline justify-between gap-4 px-4 py-2 first:pt-3 last:pb-3"
            >
              <span className="text-ink-soft">{row.label}</span>
              <span className="text-right text-ink">{row.value}</span>
            </div>
          ))}
      </Card>

      {client.notes ? (
        <p className="whitespace-pre-line text-sm text-ink-soft">{client.notes}</p>
      ) : null}

      <form action={setClientStatus} className="flex items-end gap-2">
        <input type="hidden" name="clientId" value={client.id} />
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-ink">
          Estado de la relación
          <select
            name="status"
            defaultValue={client.status}
            className="tap w-full rounded-control border border-line bg-surface px-3 py-2 text-base text-ink"
          >
            {CLIENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {clientStatusLabel(status)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className={buttonClass({ variant: "secondary", className: "shrink-0" })}
        >
          Guardar
        </button>
      </form>

      <section className="flex flex-col gap-3">
        <SectionTitle>Actividad</SectionTitle>
        <Card className="px-4 py-4">
          <ClientNoteForm clientId={client.id} />
        </Card>

        {client.notesLog.length === 0 ? (
          <p className="text-sm text-ink-soft">
            Sin actividad registrada. Anota la primera llamada o visita.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {client.notesLog.map((note) => (
              <li key={note.id} className="flex gap-3">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand/40" />
                <div className="flex min-w-0 flex-col gap-0.5 border-l border-line pl-3 pb-2">
                  <span className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
                    {noteKindLabel(note.kind)} · {dateTimeFormat.format(note.occurredAt)}
                  </span>
                  <span className="whitespace-pre-line text-sm text-ink">
                    {note.body}
                  </span>
                  {note.authorName ? (
                    <span className="text-xs text-ink-soft">{note.authorName}</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Obras y partes</SectionTitle>

        {client.projects.length === 0 ? (
          <p className="text-sm text-ink-soft">Este cliente todavía no tiene obras.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {client.projects.map((project) => (
              <li key={project.id}>
                <Card className="flex flex-col gap-2 px-4 py-3">
                  <span className="flex flex-col">
                    <span className="font-medium text-ink">{project.name}</span>
                    <span className="text-sm text-ink-soft">
                      {project.address ? `${project.address} · ` : ""}
                      desde {dateFormat.format(project.createdAt)}
                    </span>
                  </span>
                  <ProjectStatusForm projectId={project.id} status={project.status} />
                </Card>
              </li>
            ))}
          </ul>
        )}

        <ProjectForm clientId={client.id} />

        {client.workOrders.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {client.workOrders.map((workOrder) => (
              <li key={workOrder.id}>
                <Link href={`/partes/${workOrder.id}`} className="block">
                  <Card className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-brand-soft/30">
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium text-ink">
                        {workOrder.title}
                      </span>
                      <span className="tabular text-xs text-ink-soft">
                        {workOrder.completedAt
                          ? dateFormat.format(workOrder.completedAt)
                          : "sin completar"}
                        {" · "}
                        {formatCents(workOrder.totalCents)}
                      </span>
                    </span>
                    <StatusBadge tone={WORK_ORDER_TONE[workOrder.status]}>
                      {workOrderStatusLabel(workOrder.status)}
                    </StatusBadge>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <Link
        href="/clientes"
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a clientes
      </Link>
    </>
  );
}
