import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ClientAvatar } from "@/components/clients/client-avatar";
import { ClientHistory } from "@/components/clients/client-history";
import { BuildingIcon, ClipIcon, ClockIcon, CheckCircleIcon } from "@/components/ui/icons";
import { clientHistory } from "@/lib/clients/history";
import { telLink } from "@/lib/domain/phone";
import { listQuotes } from "@/lib/quotes/queries";
import { quoteStatusLabel, quoteStatusTone } from "@/lib/quotes/domain";
import { ProjectForm } from "@/components/clients/project-form";
import { ProjectStatusForm } from "@/components/clients/project-status-form";
import { buttonClass, Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { setClientStatus } from "@/lib/clients/actions";
import {
  CLIENT_STATUSES,
  clientStatusLabel,
  clientTypeLabel,
  attentionReason,
  clientStatusTone,
  whatsappLink,
} from "@/lib/clients/domain";
import { getClientDetail } from "@/lib/clients/queries";
import { workOrderStatusLabel } from "@/lib/domain/work-orders";
import { Role, type WorkOrderStatus } from "@/lib/generated/prisma/client";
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

const followDate = new Intl.DateTimeFormat("es-ES", { dateStyle: "full", timeZone: "Europe/Madrid" });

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
  const [client, quotes] = await Promise.all([
    getClientDetail(company.id, id),
    listQuotes(company.id, undefined, id),
  ]);

  if (!client) {
    notFound();
  }

  const now = new Date();
  const warning = attentionReason(client, now);
  const phone = client.contactPhone || client.phone;
  const tel = telLink(phone);
  const wa = whatsappLink(phone);
  const edit = `/clientes/${client.id}/editar`;
  const secondary = buttonClass({ variant: "secondary", size: "sm" });
  const contact = [
    ["Responsable", client.ownerName],
    ["Interlocutor", [client.contactName, client.contactRole].filter(Boolean).join(" · ")],
    ["Teléfono de contacto", client.contactPhone, telLink(client.contactPhone)],
    ["Teléfono", client.phone, telLink(client.phone)],
    ["Correo", client.email, client.email && "mailto:" + client.email],
    ["NIF", client.nif],
    ["Origen", client.source],
    ["Último contacto", client.lastContactAt ? dateFormat.format(client.lastContactAt) : "Sin registrar"],
  ];

  return (
    <div className="@container flex flex-col gap-5 wrap-anywhere">
      <Link href="/clientes" className="self-start text-sm font-medium text-brand hover:underline">‹ Clientes</Link>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-auto items-center gap-4">
          <ClientAvatar name={client.name} large />
          <div className="min-w-0">
            <h1 className="font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">{client.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <StatusBadge tone={clientStatusTone(client.status)}>{clientStatusLabel(client.status)}</StatusBadge>
              {clientTypeLabel(client.type)}{client.address && " · " + client.address}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {tel && <a href={tel} className={secondary}>Llamar</a>}
          {wa && <a href={wa} target="_blank" rel="noreferrer" className={secondary}>WhatsApp</a>}
          <Link href={`/presupuestos/nuevo?cliente=${client.id}`} className={buttonClass({ size: "sm" })}>
            + Presupuesto
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 @xl:grid-cols-[1fr_1fr_1.6fr]">
        {[
          { label: "Obras", value: client.totals.projects, Icon: BuildingIcon },
          { label: "Partes", value: client.totals.workOrders, Icon: ClipIcon },
          { label: "Importe de partes completados", value: formatCents(client.totals.revenueCents), Icon: CheckCircleIcon },
        ].map(({ label, value, Icon }) => (
          <Card key={label} className="flex items-center gap-3 px-3 py-3 last:col-span-2 @xl:last:col-span-1 @3xl:px-panel">
            <Icon className="hidden size-7 shrink-0 text-brand @3xl:block" />
            <div className="@3xl:border-l @3xl:border-line @3xl:pl-3">
              <p className="text-sm text-ink-soft">{label}</p>
              <p className="tabular text-2xl font-semibold text-brand">{value}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid items-start gap-4 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
        <div className="flex min-w-0 flex-col gap-4 @3xl:col-start-2 @3xl:row-start-1">
          <Link href={edit + "#nextFollowUpAt"} className="flex items-center gap-4 rounded-card bg-brand p-panel text-paper shadow-card hover:bg-brand/95">
            <ClockIcon className="size-8 shrink-0" />
            <div className="flex-1 border-l border-paper/30 pl-4">
              <p className="text-sm">Próximo seguimiento</p>
              <p className="font-display text-xl font-semibold @xl:text-2xl">
                {client.nextFollowUpAt ? followDate.format(client.nextFollowUpAt) : "Programar seguimiento"}
              </p>
              {warning && <p className="mt-1 text-sm font-medium">{warning.label}</p>}
            </div>
            <span aria-hidden="true" className="text-2xl">›</span>
          </Link>
          <ClientHistory clientId={client.id} entries={clientHistory(client.notesLog, quotes, client.workOrders)} />
        </div>

        <Card as="section" className="flex min-w-0 flex-col gap-4 p-panel">
          <SectionTitle action={<Link href={edit} className={secondary}>Editar</Link>}>Contacto</SectionTitle>
          <dl className="grid gap-3 text-sm">
            {contact.map(([label, value, href]) => value && (
              <div key={label}>
                <dt className="text-xs text-ink-soft">{label}</dt>
                <dd className="font-medium">
                  {href ? <a className="text-accent-ink underline" href={href}>{value}</a> : value}
                </dd>
              </div>
            ))}
          </dl>
          {client.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-line pt-4">
              {client.tags.map((tag) => <span key={tag} className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent-ink">{tag}</span>)}
            </div>
          )}
          {client.notes && <p className="text-sm whitespace-pre-line text-ink-soft">{client.notes}</p>}
          <form action={setClientStatus} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="clientId" value={client.id} />
            <label className="flex min-w-28 flex-1 flex-col gap-1 text-sm font-medium text-ink">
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
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <SectionTitle>Presupuestos ({quotes.length})</SectionTitle>
        {quotes.length === 0 && <p className="text-sm text-ink-soft">Sin presupuestos para este cliente.</p>}
        <ul className="grid gap-2">
          {quotes.map((quote) => (
            <li key={quote.id}>
              <Link href={`/presupuestos/${quote.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3 shadow-card hover:bg-brand-soft/30">
                <div>
                  <p className="font-medium text-brand">{quote.title}</p>
                  <p className="text-xs text-ink-soft">{quote.number} · {dateFormat.format(quote.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="tabular font-semibold">{formatCents(quote.totalCents)}</span>
                  <StatusBadge tone={quote.expired ? "danger" : quoteStatusTone(quote.status)}>
                    {quote.expired ? "Caducado" : quoteStatusLabel(quote.status)}
                  </StatusBadge>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Obras ({client.projects.length})</SectionTitle>

        {client.projects.length === 0 ? (
          <p className="text-sm text-ink-soft">Este cliente todavía no tiene obras.</p>
        ) : (
          <ul className="grid gap-3 @3xl:grid-cols-2">
            {client.projects.map((project) => (
              <li key={project.id}>
                <Card className="flex h-full flex-col justify-between gap-3 p-panel">
                  <Link href={`/clientes/${client.id}/obras/${project.id}`} className="group flex flex-col gap-1">
                    <span className="font-display text-xl font-semibold text-brand group-hover:underline">{project.name}</span>
                    <span className="text-sm text-ink-soft">
                      {project.address ? `${project.address} · ` : ""}
                      desde {dateFormat.format(project.createdAt)}
                    </span>
                    <span className="mt-1 text-sm font-medium text-accent-ink">Abrir expediente →</span>
                  </Link>
                  <ProjectStatusForm projectId={project.id} status={project.status} />
                </Card>
              </li>
            ))}
          </ul>
        )}

        <details className="rounded-card border border-line bg-surface p-panel">
          <summary className="tap cursor-pointer font-medium text-brand">+ Nueva obra</summary>
          <ProjectForm clientId={client.id} />
        </details>

        <SectionTitle>Partes ({client.workOrders.length})</SectionTitle>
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
        ) : <p className="text-sm text-ink-soft">Sin partes registrados.</p>}
      </section>

      <Link
        href="/clientes"
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a clientes
      </Link>
    </div>
  );
}
