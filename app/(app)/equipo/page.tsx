import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";

import { InviteForm } from "@/components/invitations/invite-form";
import { buttonClass, Card, SectionTitle, Stat, StatusBadge } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { ClientAvatar as Avatar } from "@/components/clients/client-avatar";
import { ContactActions, Skills } from "@/components/team/member-contact";
import { roleLabel } from "@/lib/domain/roles";
import { Role } from "@/lib/generated/prisma/client";
import { revokeInvitation } from "@/lib/invitations/actions";
import { listPendingInvitations } from "@/lib/invitations/queries";
import { assignWorkOrder } from "@/lib/team/actions";
import { getTeamBoard } from "@/lib/team/queries";
import { listTeamAccess } from "@/lib/team/access";
import { AccessControl } from "@/components/team/access-control";
import { formatClock, formatDuration } from "@/lib/time-tracking/format";
import { workOrderStatusLabel } from "@/lib/domain/work-orders";

export const metadata: Metadata = {
  title: "Equipo",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
});

export default async function TeamPage() {
  const { company, user } = await requireRole(Role.ADMIN, Role.MANAGER);
  const isAdmin = user.role === Role.ADMIN;

  const now = new Date();
  const [board, pending, accounts] = await Promise.all([
    getTeamBoard(company.id, now),
    isAdmin ? listPendingInvitations(company.id) : Promise.resolve([]),
    isAdmin ? listTeamAccess() : Promise.resolve([]),
  ]);

  const technicians = board.members.map((member) => ({
    id: member.id,
    name: member.name,
  }));

  const roleOptions = [Role.TECHNICIAN, Role.MANAGER, Role.ADMIN].map((role) => ({
    value: role,
    label: roleLabel(role),
  }));

  // El enlace de invitación debe apuntar SIEMPRE al mismo sitio que el correo
  // (`APP_URL`), no al host desde el que se esté navegando: si el jefe entra por
  // una URL de previsualización, el invitado recibiría esa URL y no la buena.
  const configuredOrigin = (process.env.APP_URL ?? "").replace(/\/+$/, "");
  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  const forwardedProto = requestHeaders.get("x-forwarded-proto");
  const protocol =
    forwardedProto ?? (process.env.NODE_ENV === "production" ? "https" : "http");
  const requestOrigin = host ? `${protocol}://${host}` : "";
  const origin = configuredOrigin || requestOrigin;

  return (
    <div className="@container flex flex-col gap-5 wrap-anywhere">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">Equipo</h1>
          <p className="mt-1 text-sm text-ink-soft">Jornadas, especialidades y reparto de trabajo</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {board.unassigned.length > 0 && (
            <a href="#asignar" className={buttonClass({ variant: "secondary", size: "sm" })}>Repartir trabajo</a>
          )}
          {isAdmin && <a href="#invitar" className={buttonClass({ size: "sm" })}>+ Invitar</a>}
        </div>
      </header>

      <section aria-label="Resumen del equipo" className="grid grid-cols-2 gap-3 @3xl:grid-cols-[1.3fr_1fr_1fr_1.3fr]">
        <div className="flex flex-col justify-center gap-1 rounded-card bg-brand p-3 text-paper shadow-card @xl:p-panel">
          <h2 className="text-sm">Con jornada abierta</h2>
          <p className="tabular text-2xl font-semibold">{board.summary.clockedIn} de {board.summary.activePeople}</p>
          <p className="text-xs">Personas activas</p>
        </div>
        <Stat label="Partes abiertos" value={board.summary.openWorkOrders} />
        <Stat label="Sin asignar" value={board.summary.unassignedCount} tone={board.summary.unassignedCount ? "danger" : "neutral"} />
        <Card className="flex flex-col justify-center gap-1 p-3 @xl:p-panel">
          <h2 className="text-sm text-ink-soft">Horas fichadas</h2>
          <strong className="tabular text-xl text-brand @xl:text-2xl">{formatDuration(board.summary.hoursThisWeekMs)}</strong>
          <p className="text-xs text-ink-soft">Esta semana</p>
        </Card>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 @3xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <SectionTitle>Personas ({board.members.length})</SectionTitle>
          <ul className="mt-3 grid grid-cols-1 gap-3">
            {board.members.map((member) => (
              <li key={member.id}>
                <Card className="flex flex-col gap-3 p-panel">
                  <Link href={`/equipo/${member.id}`} className="group flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={member.name} />
                      <div>
                        <h3 className="font-display text-xl font-semibold text-brand group-hover:underline">{member.name}</h3>
                        <p className="text-sm text-ink-soft">{roleLabel(member.role)}</p>
                      </div>
                    </div>
                    <StatusBadge tone={member.clockedInSince ? "done" : "neutral"}>
                      {member.clockedInSince ? "Desde las " + formatClock(member.clockedInSince) : "Sin fichar"}
                    </StatusBadge>
                  </Link>
                  {member.skills.length > 0 && <Skills skills={member.skills} />}
                  <div className="tabular flex flex-wrap gap-x-4 gap-y-1 rounded-control bg-paper px-3 py-2 text-sm text-ink-soft">
                    <span><b className="text-brand">{member.openCount}</b> {member.openCount === 1 ? "abierto" : "abiertos"}</span>
                    <span><b className="text-brand">{member.completedThisWeek}</b> {member.completedThisWeek === 1 ? "cierre" : "cierres"} esta semana</span>
                    <span><b className="text-brand">{formatDuration(member.hoursThisWeekMs)}</b> esta semana</span>
                  </div>
                  {member.openCount ? (
                    <ul className="divide-y divide-line">
                      {member.openWorkOrders.map((order) => (
                        <li key={order.id}>
                          <Link href={`/partes/${order.id}`} className="tap flex flex-wrap items-center justify-between gap-1 text-sm font-medium hover:underline">
                            {order.title}
                            <span className="text-xs text-ink-soft">{workOrderStatusLabel(order.status)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-sm text-ink-soft">Sin partes abiertos.</p>}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                    <Link href={`/equipo/${member.id}`} className="tap inline-flex items-center text-sm font-semibold text-brand hover:underline">
                      Ver ficha profesional →
                    </Link>
                    <ContactActions member={member} />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        <aside className="grid min-w-0 grid-cols-1 gap-4">
          <section id="asignar" className="scroll-mt-28 rounded-card border border-line bg-surface p-panel shadow-card">
            <SectionTitle>Sin asignar ({board.unassigned.length})</SectionTitle>
            {!board.unassigned.length && <p className="mt-3 text-sm text-ink-soft">Todos los partes abiertos tienen responsable.</p>}
            <ul className="mt-2 divide-y divide-line">
              {board.unassigned.map((workOrder) => (
                <li key={workOrder.id}>
                  <div className="flex flex-col gap-3 py-3">
                    <Link href={`/partes/${workOrder.id}`} className="flex flex-col">
                      <span className="font-semibold text-brand hover:underline">{workOrder.title}</span>
                      <span className="text-xs text-ink-soft">
                        {workOrder.clientName} · {workOrderStatusLabel(workOrder.status)} ·{" "}
                        {dateFormat.format(workOrder.createdAt)}
                      </span>
                    </Link>

                    <form action={assignWorkOrder} className="flex flex-wrap gap-2">
                      <input type="hidden" name="workOrderId" value={workOrder.id} />
                      <select
                        name="userId"
                        required
                        defaultValue=""
                        aria-label={`Asignar ${workOrder.title}`}
                        className="tap min-w-0 flex-[1_1_9rem] rounded-control border border-line bg-surface px-2 py-1.5 text-sm text-ink"
                      >
                        <option value="" disabled>
                          Elegir responsable
                        </option>
                        {technicians.map((technician) => (
                          <option key={technician.id} value={technician.id}>
                            {technician.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className={buttonClass({ variant: "secondary", size: "sm" })}
                      >
                        Asignar
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          {isAdmin ? (
            <section id="invitar" className="flex min-w-0 scroll-mt-28 flex-col gap-3 rounded-card border border-line bg-surface p-panel shadow-card">
              <SectionTitle>Invitar a alguien</SectionTitle>
              <InviteForm roleOptions={roleOptions} origin={origin} />

              {pending.length > 0 ? (
                <ul className="flex flex-col divide-y divide-line rounded-card border border-line">
                  {pending.map((invitation) => (
                    <li
                      key={invitation.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-3 py-3"
                    >
                      <div className="flex min-w-0 flex-col">
                        <span className="text-sm font-medium text-ink">
                          {invitation.email}
                        </span>
                        <span className="text-xs text-ink-soft">
                          {roleLabel(invitation.role)} · caduca el{" "}
                          {dateFormat.format(invitation.expiresAt)}
                        </span>
                      </div>
                      <form action={revokeInvitation}>
                        <input type="hidden" name="id" value={invitation.id} />
                        <button
                          type="submit"
                          className="tap rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-line/50"
                        >
                          Revocar
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}
          {isAdmin && <AccessControl members={accounts} />}
        </aside>
      </div>
    </div>
  );
}
