import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteReferenceForm } from "@/components/clients/site-reference";
import { ownerKey } from "@/lib/offline/owner";
import { ProjectStatusForm } from "@/components/clients/project-status-form";
import { BuildingIcon } from "@/components/ui/icons";
import { buttonClass, Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { getProjectDetail } from "@/lib/clients/project-detail";
import { projectStatusLabel } from "@/lib/domain/projects";
import { workOrderStatusLabel } from "@/lib/domain/work-orders";
import { Role } from "@/lib/generated/prisma/client";
import { quoteStatusLabel, quoteStatusTone } from "@/lib/quotes/domain";
import { formatCents } from "@/lib/work-orders/money";

export const metadata: Metadata = { title: "Expediente de obra" };
export const instant = false;

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeZone: "Europe/Madrid" });
const tones = { COMPLETED: "done", CANCELLED: "danger", PENDING: "neutral", IN_PROGRESS: "active" } as const;
const documentLink = "tap inline-flex items-center text-sm font-medium text-accent-ink underline underline-offset-4";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string; obraId: string }>;
}) {
  const { company, user } = await requireRole(Role.ADMIN, Role.MANAGER);
  const { id, obraId } = await params;
  const data = await getProjectDetail(company.id, id, obraId);
  if (!data) notFound();

  const { project, orders, quotes, events, count, completedCount } = data;
  const query = new URLSearchParams({ cliente: id, obra: obraId });
  const activity = events.map((event, index) => (
    <li key={index} className="relative ml-1 border-l border-line pb-4 pl-4 last:pb-0">
      <span className="absolute top-1.5 -left-1.5 size-3 rounded-full bg-accent-ink ring-4 ring-surface" />
      <time className="text-xs text-ink-soft" dateTime={event.date.toISOString()}>{date.format(event.date)}</time>
      <p className="text-sm font-semibold text-brand">{event.label}</p>
      {event.href
        ? <Link className="text-sm text-accent-ink hover:underline" href={event.href}>{event.title}</Link>
        : <p className="text-sm text-ink-soft">{event.title}</p>}
    </li>
  ));

  return (
    <div className="@container flex flex-col gap-5 wrap-anywhere">
      <Link href={`/clientes/${id}`} className="self-start text-sm font-medium text-brand hover:underline">
        ‹ {project.clientName}
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="hidden size-16 shrink-0 place-items-center rounded-card bg-accent-soft text-brand @xl:grid">
            <BuildingIcon className="size-8" />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-widest text-accent-ink uppercase">Expediente de obra</p>
            <h1 className="my-1 font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">{project.name}</h1>
            <p className="text-sm text-ink-soft">
              {project.address && project.address + " · "}Alta el {date.format(project.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className={buttonClass({ variant: "secondary", size: "sm" })} href={`/mas/rentabilidad/${obraId}`}>Rentabilidad</Link>
          <Link className={buttonClass({ variant: "secondary", size: "sm" })} href={`/presupuestos/nuevo?${query}`}>+ Presupuesto</Link>
          <Link className={buttonClass({ size: "sm" })} href={`/partes/nuevo?${query}`}>+ Nuevo parte</Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-[1.4fr_1fr_1fr]">
        <section className="col-span-2 rounded-card bg-brand p-panel text-paper shadow-card @3xl:col-span-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium">Avance de partes</h2>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{projectStatusLabel(project.status)}</span>
          </div>
          {count > 0 ? (
            <>
              <p className="mt-2 text-sm"><strong className="tabular text-2xl">{completedCount} de {count}</strong> completados</p>
              <progress aria-label="Partes completados, sin cancelados" value={completedCount} max={count} className="mt-3 block h-2 w-full appearance-none overflow-hidden rounded-full bg-white/25 [&::-moz-progress-bar]:bg-teal-300 [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-teal-300" />
            </>
          ) : <p className="mt-3 text-sm">Sin partes activos ni completados.</p>}
        </section>
        <Card className="flex flex-col justify-center gap-1 p-3 @xl:p-panel">
          <h2 className="text-sm text-ink-soft">Presupuestos aceptados</h2>
          <p className="tabular text-lg font-semibold text-brand @xl:text-2xl">{data.acceptedCount ? formatCents(data.acceptedCents) : "—"}</p>
          <p className="text-xs text-ink-soft">IVA incluido</p>
        </Card>
        <Card className="flex flex-col justify-center gap-1 p-3 @xl:p-panel">
          <h2 className="text-sm text-ink-soft">Partes completados</h2>
          <p className="tabular text-lg font-semibold text-brand @xl:text-2xl">{completedCount ? formatCents(data.completedCents) : "—"}</p>
          <p className="text-xs text-ink-soft">Suma de líneas</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 @3xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-5">
          <Card as="section" className="min-w-0 p-panel">
            <SectionTitle>Partes y documentos ({orders.length})</SectionTitle>
            {!orders.length && <p className="mt-3 text-sm text-ink-soft">Crea el primer parte para registrar los trabajos de esta obra.</p>}
            <ul className="mt-2 divide-y divide-line">
              {orders.map((order) => (
                <li key={order.id} className="pt-4 pb-2 last:pb-0">
                  <Link href={`/partes/${order.id}`} className="group flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-brand group-hover:underline">{order.title}</h3>
                      <p className="mt-1 text-sm text-ink-soft">{order.assignedTo?.name ?? "Sin asignar"} · {formatCents(order.totalCents)}</p>
                    </div>
                    <StatusBadge tone={tones[order.status]}>{workOrderStatusLabel(order.status)}</StatusBadge>
                  </Link>
                  <div className="flex flex-wrap items-center gap-x-4">
                    {order.status === "COMPLETED" && (
                      <a className={documentLink} href={`/api/partes/${order.id}/pdf`} aria-label={"Albarán PDF de " + order.title}>Albarán PDF ↓</a>
                    )}
                    {order.attachments.length > 0 && (
                      <details className="min-w-0">
                        <summary className="tap cursor-pointer content-center text-sm font-medium text-brand">Adjuntos ({order.attachments.length})</summary>
                        <ul>
                          {order.attachments.map((file, i) => (
                            <li key={file.id}>
                              <a className={documentLink} href={`/api/adjuntos/${file.id}`} target="_blank" rel="noreferrer">
                                {file.kind === "PHOTO" ? "Foto" : file.kind === "SIGNATURE_CLIENT" ? "Firma del cliente" : "Firma del técnico"} · {i + 1} ↗
                              </a>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card as="section" className="min-w-0 p-panel">
            <SectionTitle>Presupuestos ({quotes.length})</SectionTitle>
            {!quotes.length && <p className="mt-3 text-sm text-ink-soft">Todavía no hay presupuestos vinculados a esta obra.</p>}
            <ul className="mt-2 divide-y divide-line">
              {quotes.map((quote) => (
                <li key={quote.id} className="pt-4">
                  <Link href={`/presupuestos/${quote.id}`} className="group flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-brand group-hover:underline">{quote.title}</h3>
                      <p className="mt-1 text-sm text-ink-soft">{quote.number} · {formatCents(quote.totalCents)}</p>
                    </div>
                    <StatusBadge tone={quote.expired ? "danger" : quoteStatusTone(quote.status)}>
                      {quote.expired ? "Caducado" : quoteStatusLabel(quote.status)}
                    </StatusBadge>
                  </Link>
                  <a className={documentLink} href={`/api/presupuestos/${quote.id}/pdf`} aria-label={"Presupuesto PDF " + quote.number}>Presupuesto PDF ↓</a>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <aside className="grid min-w-0 gap-5">
          <Card as="section" className="flex flex-col gap-3 p-panel">
            <SectionTitle>Estado de la obra</SectionTitle>
            <ProjectStatusForm projectId={project.id} status={project.status} />
          </Card>
          {user.role === Role.ADMIN && <SiteReferenceForm key={project.id} projectId={project.id}
            owner={ownerKey(company.id, user.id)} />}
          <Card as="section" className="p-panel">
            <SectionTitle>Evolución</SectionTitle>
            <ol className="mt-4">{activity.slice(0, 5)}</ol>
            {activity.length > 5 && (
              <details className="mt-4">
                <summary className="tap cursor-pointer text-sm font-medium text-brand">Actividad anterior ({activity.length - 5})</summary>
                <ol>{activity.slice(5)}</ol>
              </details>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
