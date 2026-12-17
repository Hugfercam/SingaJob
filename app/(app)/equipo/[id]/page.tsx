import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ClientAvatar as Avatar } from "@/components/clients/client-avatar";
import { ContactActions, ContactEditor, Skills } from "@/components/team/member-contact";
import { ClockIcon } from "@/components/ui/icons";
import { buttonClass, Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { roleLabel } from "@/lib/domain/roles";
import { workOrderStatusLabel } from "@/lib/domain/work-orders";
import { Role } from "@/lib/generated/prisma/client";
import { getTeamMember } from "@/lib/team/queries";
import { formatClock, formatDuration } from "@/lib/time-tracking/format";

export const metadata: Metadata = { title: "Ficha profesional" };
export const instant = false;

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" });

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const { id } = await params;
  const member = await getTeamMember(company.id, id);
  if (!member) notFound();

  const active = member.open.filter((order) => order.status === "IN_PROGRESS").length;
  const pending = member.open.length - active;

  return (
    <div className="@container flex flex-col gap-5 wrap-anywhere">
      <Link href="/equipo" className="self-start text-sm font-medium text-brand hover:underline">‹ Equipo</Link>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={member.name} large />
          <div>
            <p className="text-xs font-semibold tracking-widest text-accent-ink uppercase">Ficha profesional</p>
            <h1 className="my-1 font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">{member.name}</h1>
            <p className="text-sm text-ink-soft">{roleLabel(member.role)} · {company.name}</p>
          </div>
        </div>
        <Link href={`/partes/nuevo?responsable=${member.id}`} className={buttonClass({ size: "md" })}>
          + Nuevo parte
        </Link>
      </header>

      <section aria-label="Resumen de jornada y trabajo" className="grid grid-cols-2 gap-3 @3xl:grid-cols-[1.4fr_1fr_1fr]">
        <div className="col-span-2 flex items-center gap-4 rounded-card bg-brand p-panel text-paper shadow-card @3xl:col-span-1">
          <ClockIcon className="size-8 shrink-0" />
          <div className="border-l border-paper/30 pl-4">
            <h2 className="text-sm">Jornada</h2>
            <p className="font-display text-xl font-semibold">
              {member.clockedInSince ? "Desde las " + formatClock(member.clockedInSince) : "Sin fichar"}
            </p>
            {member.clockedInSince && <p className="text-xs">{date.format(member.clockedInSince)}</p>}
          </div>
        </div>
        <Card className="flex flex-col justify-center gap-1 p-3 @xl:p-panel">
          <h2 className="text-sm text-ink-soft">Horas esta semana</h2>
          <strong className="tabular text-xl text-brand @xl:text-2xl">{formatDuration(member.hoursThisWeekMs)}</strong>
        </Card>
        <Card className="flex flex-col justify-center gap-1 p-3 @xl:p-panel">
          <h2 className="text-sm text-ink-soft">Partes abiertos</h2>
          <strong className="tabular text-2xl text-brand">{member.open.length}</strong>
          <p className="text-xs text-ink-soft">{active} en curso · {pending} {pending === 1 ? "pendiente" : "pendientes"}</p>
        </Card>
      </section>

      <div className="grid grid-cols-1 items-start gap-4 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
        <Card as="section" className="flex min-w-0 flex-col gap-4 p-panel">
          <SectionTitle>Contacto</SectionTitle>
          <div className="text-sm">
            <p>{member.email}</p>
            <p className="mt-1 text-ink-soft">{member.phone || "Sin teléfono registrado"}</p>
          </div>
          <ContactActions member={member} />
          <h3 className="text-sm font-semibold text-brand">Especialidades</h3>
          {member.skills.length ? <Skills skills={member.skills} /> : <p className="text-sm text-ink-soft">Sin especialidades registradas.</p>}
          <ContactEditor member={member} />
        </Card>
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <Card as="section" className="p-panel">
            <SectionTitle>Trabajos asignados</SectionTitle>
            {!member.open.length && <p className="mt-3 text-sm text-ink-soft">No tiene partes abiertos.</p>}
            <ul className="mt-2 divide-y divide-line">
              {member.open.map((order) => (
                <li key={order.id}>
                  <Link href={`/partes/${order.id}`} className="group flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <h3 className="font-semibold text-brand group-hover:underline">{order.title}</h3>
                      <p className="mt-1 text-sm text-ink-soft">{order.client.name}{order.project && " · " + order.project.name}</p>
                    </div>
                    <StatusBadge tone={order.status === "IN_PROGRESS" ? "active" : "neutral"}>
                      {workOrderStatusLabel(order.status)}
                    </StatusBadge>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <Card as="section" className="p-panel">
            <SectionTitle action={<StatusBadge tone="done">{member.completedThisWeek} esta semana</StatusBadge>}>
              Últimos partes completados
            </SectionTitle>
            {!member.recent.length && <p className="mt-3 text-sm text-ink-soft">Sin partes completados.</p>}
            <ol className="mt-5">
              {member.recent.map((order) => (
                <li key={order.id} className="relative ml-1 border-l border-line pb-4 pl-5 last:pb-0">
                  <span className="absolute top-1.5 -left-1.5 size-3 rounded-full bg-accent-ink ring-4 ring-surface" />
                  <Link href={`/partes/${order.id}`} className="group flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold text-brand group-hover:underline">{order.title}</span>
                    {order.completedAt && <time dateTime={order.completedAt.toISOString()} className="text-xs text-ink-soft">{date.format(order.completedAt)}</time>}
                  </Link>
                  <p className="text-sm text-ink-soft">{order.client.name}{order.project && " · " + order.project.name}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
