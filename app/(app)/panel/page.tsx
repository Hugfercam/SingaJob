import { SiteMap } from "@/components/dashboard/site-map";
import { ownerKey } from "@/lib/offline/owner";
import type { Metadata } from "next";
import Link from "next/link";

import { AttentionList } from "@/components/dashboard/attention-list";
import { WeeklyChart } from "@/components/dashboard/weekly-chart";
import { requireSession } from "@/lib/auth/guards";
import { countClientsAndProjects } from "@/lib/clients/queries";
import {
  buttonClass,
  Card,
  SectionTitle,
  StatusBadge,
} from "@/components/ui/primitives";
import {
  CheckCircleIcon,
  ClipIcon,
  ClockIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { getAttention, getTeamSummary, getWeeklyActivity } from "@/lib/dashboard/queries";
import { workOrderStatusLabel } from "@/lib/domain/work-orders";
import { Role, type WorkOrderStatus } from "@/lib/generated/prisma/client";
import { countWorkOrders, listWorkOrders } from "@/lib/work-orders/queries";

export const metadata: Metadata = {
  title: "Hoy",
};

// Depende de la sesión: se renderiza en cada petición, nunca en el build.
export const instant = false;

const TONE: Record<WorkOrderStatus, "neutral" | "active" | "done" | "danger"> = {
  PENDING: "neutral",
  IN_PROGRESS: "active",
  COMPLETED: "done",
  CANCELLED: "danger",
};

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export default async function HomePage() {
  const { user, company } = await requireSession();
  const isOffice = user.role === Role.ADMIN || user.role === Role.MANAGER;

  const viewer = { role: user.role, userId: user.id };

  const [counts, companyTotals, recent, attention, activity, team] = await Promise.all([
    countWorkOrders(company.id, viewer),
    isOffice ? countClientsAndProjects(company.id) : null,
    listWorkOrders(company.id, viewer, undefined, "recent"),
    getAttention(company.id, viewer),
    getWeeklyActivity(company.id, viewer),
    isOffice ? getTeamSummary(company.id) : null,
  ]);

  const firstSteps = isOffice && recent.length === 0;
  const needsClient = companyTotals?.clients === 0;
  const indicators = [
    { status: "IN_PROGRESS", label: "Partes en curso", value: counts.inProgress, Icon: ClockIcon, color: "bg-brand-soft border-brand/15" },
    { status: "PENDING", label: "Pendientes", value: counts.pending, Icon: ClipIcon, color: "bg-surface border-line" },
    { status: "COMPLETED", label: "Completados", value: counts.completed, Icon: CheckCircleIcon, color: "bg-accent-soft border-ok/20" },
  ];
  const card = "min-w-0 p-4 sm:p-5";
  const link = "text-sm font-semibold text-brand underline underline-offset-4 hover:text-accent-ink";

  return (
    <div className="@container flex flex-col gap-5">
      <header className="flex flex-col gap-4 @lg:flex-row @lg:items-center @lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-wider text-accent-ink uppercase">
            {dateFormat.format(new Date())}
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold wrap-anywhere text-brand sm:text-5xl">
            Hola, {user.name.split(" ")[0]}
          </h1>
          {firstSteps && <p className="mt-1 text-sm text-ink-soft">Te damos la bienvenida a SignaJob.</p>}
        </div>
        {!firstSteps && (
          <Link
            href={isOffice ? "/partes/nuevo" : "/partes"}
            className={buttonClass({ className: "shrink-0" })}
          >
            {isOffice ? <><span aria-hidden="true" className="text-xl">+</span> Nuevo parte</> : "Mis partes"}
          </Link>
        )}
      </header>

      {firstSteps && (
        <section className="rounded-card bg-brand p-5 text-paper shadow-card">
          <p className="text-xs font-bold tracking-wider text-accent-light uppercase">
            Primeros pasos · {needsClient ? "1" : "2"} de 2
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold">
            {needsClient ? "Añade tu primer cliente" : "Prepara tu primer parte"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed">
            {needsClient
              ? "Con el nombre basta para empezar. Después podrás crear un parte para ese cliente."
              : "Elige un cliente y describe el trabajo. Podrás añadir las fotos y recoger la firma en la obra."}
          </p>
          <Link
            href={needsClient ? "/clientes/nuevo" : "/partes/nuevo"}
            className={buttonClass({ variant: "secondary", className: "mt-4" })}
          >
            {needsClient ? "Añadir cliente" : "Crear parte"} <span aria-hidden="true">→</span>
          </Link>
        </section>
      )}

      <nav aria-label="Partes por estado" className="grid grid-cols-3 gap-2 sm:gap-4">
        {indicators.map(({ status, label, value, Icon, color }) => (
          <Link
            key={status}
            href={`/partes?estado=${status}`}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-card border px-1 py-3 text-brand shadow-card transition-shadow hover:shadow-md @2xl:flex-row @2xl:gap-4 @2xl:py-5 ${color}`}
          >
            <Icon className="size-6 shrink-0 @2xl:size-9" />
            <span className="flex min-w-0 flex-col text-center @2xl:border-l @2xl:border-brand/20 @2xl:pl-4 @2xl:text-left">
              <span className="text-[clamp(11px,3.8cqw,1rem)] font-semibold wrap-anywhere">{label}</span>
              <span className="tabular font-display text-3xl leading-tight font-bold @2xl:text-4xl">{value}</span>
            </span>
          </Link>
        ))}
      </nav>

      {isOffice && <SiteMap key={user.id} owner={ownerKey(company.id, user.id)} />}

      <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Card as="section" className={`${card} @3xl:col-start-2 @3xl:row-start-1`}>
          <SectionTitle>Requiere atención</SectionTitle>
          {attention.length ? (
            <AttentionList items={attention} />
          ) : (
            <p className="mt-5 flex items-center gap-2 text-sm text-ok">
              <CheckCircleIcon className="size-5 shrink-0" />
              Sin avisos pendientes.
            </p>
          )}
        </Card>

        <Card as="section" className={`${card} @3xl:col-start-1 @3xl:row-start-1`}>
          <SectionTitle>Actividad</SectionTitle>
          <WeeklyChart summary={activity} />
        </Card>

        <Card as="section" className={`${card} ${isOffice ? "" : "@3xl:col-span-2"}`}>
          <SectionTitle action={<Link href="/partes" className={link}>Ver todos</Link>}>
            Últimos partes
          </SectionTitle>
          {recent.length === 0 ? (
            <p className="mt-4 text-sm text-ink-soft">
              {isOffice ? "Aquí aparecerán tus últimos partes." : "Todavía no tienes partes asignados."}
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {recent.map((order) => (
                <li key={order.id}>
                  <Link href={`/partes/${order.id}`} className="tap group flex flex-wrap items-center justify-between gap-2 py-3">
                    <span className="min-w-0 flex-1 basis-36">
                      <span className="block truncate font-semibold text-brand group-hover:underline">{order.title}</span>
                      <span className="block truncate text-sm text-ink-soft">
                        {order.clientName}{isOffice && ` · ${order.assigneeName ?? "Sin asignar"}`}
                      </span>
                    </span>
                    <StatusBadge tone={TONE[order.status]}>{workOrderStatusLabel(order.status)}</StatusBadge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {team && companyTotals && (
          <Card as="section" className={card}>
            <SectionTitle action={<Link href="/equipo" className={link}>Ver equipo</Link>}>
              Equipo
            </SectionTitle>
            <div className="my-5 flex items-center gap-4 text-brand">
              <UsersIcon className="size-9 shrink-0" />
              <div className="border-l border-line pl-4">
                <p className="text-lg font-bold">{team.clockedIn} en jornada</p>
                <p className="text-sm text-ink-soft">{team.active} {team.active === 1 ? "persona activa" : "personas activas"}</p>
              </div>
            </div>
            <Link href="/clientes" className="tap flex items-center justify-between gap-2 border-t border-line pt-3 text-sm font-medium text-brand hover:underline">
              {companyTotals.clients} {companyTotals.clients === 1 ? "cliente" : "clientes"} · {companyTotals.projects} {companyTotals.projects === 1 ? "obra" : "obras"}
              <span aria-hidden="true">→</span>
            </Link>
          </Card>
        )}
      </div>
    </div>
  );
}
