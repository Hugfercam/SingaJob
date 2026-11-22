import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";

import { InviteForm } from "@/components/invitations/invite-form";
import { buttonClass, Card, SectionTitle, Stat } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/db";
import { roleLabel } from "@/lib/domain/roles";
import { tenantScope } from "@/lib/domain/tenant";
import { Role } from "@/lib/generated/prisma/client";
import { revokeInvitation } from "@/lib/invitations/actions";
import { listPendingInvitations } from "@/lib/invitations/queries";
import { assignWorkOrder, updateUserContact } from "@/lib/team/actions";
import { telLink, whatsappLink } from "@/lib/domain/phone";
import { getTeamBoard } from "@/lib/team/queries";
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
  const [board, users, pending] = await Promise.all([
    getTeamBoard(company.id, now),
    getPrisma().user.findMany({
      where: tenantScope(company.id),
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, role: true, active: true },
    }),
    isAdmin ? listPendingInvitations(company.id) : Promise.resolve([]),
  ]);

  const emailById = new Map(users.map((member) => [member.id, member.email]));
  const activeById = new Map(users.map((member) => [member.id, member.active]));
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
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl leading-tight font-semibold text-ink">
          Equipo
        </h1>
        <p className="text-sm text-ink-soft">
          Quién trabaja, en qué y cuánto lleva esta semana.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Personas" value={board.summary.activePeople} />
        <Stat
          label="Abiertos"
          value={board.summary.openWorkOrders}
          tone="active"
        />
        <Stat
          label="Sin asignar"
          value={board.summary.unassignedCount}
          tone={board.summary.unassignedCount > 0 ? "danger" : "neutral"}
        />
        <Stat
          label="Horas"
          value={formatDuration(board.summary.hoursThisWeekMs)}
          hint="esta semana"
          tone="done"
        />
      </section>

      {board.unassigned.length > 0 ? (
        <section className="flex flex-col gap-2">
          <SectionTitle>Sin asignar</SectionTitle>
          <ul className="flex flex-col gap-2">
            {board.unassigned.map((workOrder) => (
              <li key={workOrder.id}>
                <Card className="flex flex-col gap-2 px-4 py-3">
                  <Link href={`/partes/${workOrder.id}`} className="flex flex-col">
                    <span className="font-medium text-ink">{workOrder.title}</span>
                    <span className="text-xs text-ink-soft">
                      {workOrder.clientName} · creado el{" "}
                      {dateFormat.format(workOrder.createdAt)}
                    </span>
                  </Link>

                  <form action={assignWorkOrder} className="flex gap-2">
                    <input type="hidden" name="workOrderId" value={workOrder.id} />
                    <select
                      name="userId"
                      required
                      defaultValue=""
                      aria-label={`Asignar ${workOrder.title}`}
                      className="tap min-w-0 flex-1 rounded-control border border-line bg-surface px-2 py-1.5 text-sm text-ink"
                    >
                      <option value="" disabled>
                        Elegir técnico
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
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-2">
        <SectionTitle>Carga por persona</SectionTitle>

        <ul className="flex flex-col gap-2">
          {board.members.map((member) => (
            <li key={member.id}>
              <Card className="flex flex-col gap-2 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium text-ink">
                      {member.name}
                      {activeById.get(member.id) === false ? (
                        <span className="ml-2 rounded bg-line/50 px-1.5 py-0.5 text-xs font-normal text-ink-soft">
                          inactivo
                        </span>
                      ) : null}
                    </span>
                    <span className="truncate text-xs text-ink-soft">
                      {roleLabel(member.role)}
                      {emailById.get(member.id)
                        ? ` · ${emailById.get(member.id)}`
                        : ""}
                    </span>
                  </div>

                  <span
                    className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${
                      member.clockedInSince
                        ? "bg-brand-soft text-brand"
                        : "bg-line/60 text-ink-soft"
                    }`}
                  >
                    {member.clockedInSince
                      ? `Fichado desde ${formatClock(member.clockedInSince)}`
                      : "Sin fichar"}
                  </span>
                </div>

                {member.phone || emailById.get(member.id) ? (
                  <div className="flex flex-wrap gap-1.5">
                    {whatsappLink(member.phone) ? (
                      <a
                        href={whatsappLink(member.phone) ?? "#"}
                        target="_blank"
                        rel="noreferrer"
                        className={buttonClass({ variant: "secondary", size: "sm" })}
                      >
                        WhatsApp
                      </a>
                    ) : null}
                    {telLink(member.phone) ? (
                      <a
                        href={telLink(member.phone) ?? "#"}
                        className={buttonClass({ variant: "secondary", size: "sm" })}
                      >
                        Llamar
                      </a>
                    ) : null}
                    {emailById.get(member.id) ? (
                      <a
                        href={`mailto:${emailById.get(member.id)}`}
                        className={buttonClass({ variant: "ghost", size: "sm" })}
                      >
                        Email
                      </a>
                    ) : null}
                    {member.phone ? (
                      <span className="tabular self-center text-xs text-ink-soft">
                        {member.phone}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <div className="tabular flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                  <span>
                    {member.openCount} {member.openCount === 1 ? "abierto" : "abiertos"}
                  </span>
                  <span>{member.completedThisWeek} esta semana</span>
                  <span>{formatDuration(member.hoursThisWeekMs)} fichadas</span>
                </div>

                {member.openWorkOrders.length > 0 ? (
                  <ul className="flex flex-col gap-0.5">
                    {member.openWorkOrders.map((workOrder) => (
                      <li key={workOrder.id}>
                        <Link
                          href={`/partes/${workOrder.id}`}
                          className="flex items-baseline justify-between gap-2 text-sm text-ink hover:underline"
                        >
                          <span className="truncate">{workOrder.title}</span>
                          <span className="shrink-0 text-xs text-ink-soft">
                            {workOrderStatusLabel(workOrder.status)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-ink-soft">Sin trabajo asignado.</p>
                )}

                {member.skills.length > 0 ? (
                  <span className="flex flex-wrap gap-1">
                    {member.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded bg-brand-soft/60 px-1.5 py-0.5 text-[11px] text-brand"
                      >
                        {skill}
                      </span>
                    ))}
                  </span>
                ) : null}

                <form action={updateUserContact} className="flex flex-col gap-1.5">
                  <input type="hidden" name="userId" value={member.id} />
                  <div className="flex gap-2">
                    <input
                      name="phone"
                      type="tel"
                      defaultValue={member.phone ?? ""}
                      placeholder="Teléfono"
                      aria-label={`Teléfono de ${member.name}`}
                      maxLength={40}
                      className="tap w-36 rounded-control border border-line bg-surface px-2 py-1.5 text-xs text-ink"
                    />
                    <input
                      name="skills"
                      defaultValue={member.skills.join(", ")}
                      placeholder="Especialidades: fontanería, electricidad"
                      aria-label={`Especialidades de ${member.name}`}
                      className="tap min-w-0 flex-1 rounded-control border border-line bg-surface px-2 py-1.5 text-xs text-ink"
                    />
                    <button
                      type="submit"
                      className={buttonClass({ variant: "ghost", size: "sm" })}
                    >
                      Guardar
                    </button>
                  </div>
                </form>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      {isAdmin ? (
        <section className="flex flex-col gap-3">
          <SectionTitle>Invitar a alguien</SectionTitle>
          <InviteForm roleOptions={roleOptions} origin={origin} />

          {pending.length > 0 ? (
            <ul className="flex flex-col divide-y divide-line rounded-card border border-line">
              {pending.map((invitation) => (
                <li
                  key={invitation.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-ink">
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
                      className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-line/50"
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
    </>
  );
}
