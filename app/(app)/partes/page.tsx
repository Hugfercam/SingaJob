import type { Metadata } from "next";
import Link from "next/link";

import { requireSession } from "@/lib/auth/guards";
import {
  buttonClass,
  Card,
  EmptyState,
  StatusBadge,
} from "@/components/ui/primitives";
import {
  WORK_ORDER_STATUSES,
  isWorkOrderStatus,
  workOrderStatusLabel,
} from "@/lib/domain/work-orders";
import { Role, type WorkOrderStatus } from "@/lib/generated/prisma/client";
import { countWorkOrders, listWorkOrders } from "@/lib/work-orders/queries";

export const metadata: Metadata = {
  title: "Partes",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

const TONE: Record<WorkOrderStatus, "neutral" | "active" | "done" | "danger"> = {
  PENDING: "neutral",
  IN_PROGRESS: "active",
  COMPLETED: "done",
  CANCELLED: "danger",
};

export default async function WorkOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const auth = await requireSession();
  const params = await searchParams;
  const rawStatus = typeof params.estado === "string" ? params.estado : "";
  const status = isWorkOrderStatus(rawStatus) ? rawStatus : undefined;

  const viewer = { role: auth.user.role, userId: auth.user.id };
  const [workOrders, counts] = await Promise.all([
    listWorkOrders(auth.company.id, viewer, status),
    countWorkOrders(auth.company.id, viewer),
  ]);

  const total =
    counts.pending + counts.inProgress + counts.completed + counts.cancelled;
  const countByStatus: Record<WorkOrderStatus, number> = {
    PENDING: counts.pending,
    IN_PROGRESS: counts.inProgress,
    COMPLETED: counts.completed,
    CANCELLED: counts.cancelled,
  };
  const isOffice =
    auth.user.role === Role.ADMIN || auth.user.role === Role.MANAGER;

  // El listado general puede estar limitado a 100 pendientes.
  const resume = !isOffice && !status && counts.inProgress > 0
    ? workOrders.find((order) => order.status === "IN_PROGRESS") ??
      (await listWorkOrders(auth.company.id, viewer, "IN_PROGRESS"))[0]
    : undefined;
  const remaining = workOrders.filter((order) => order.id !== resume?.id);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-widest text-accent-ink uppercase">
            {isOffice ? "Operaciones" : "Trabajo de campo"}
          </p>
          <h1 className="font-display text-3xl font-semibold text-ink">
            {isOffice ? "Partes" : "Mis partes"}
          </h1>
          <p className="text-sm text-ink-soft">
            {counts.pending} por empezar · {counts.inProgress} en curso
          </p>
        </div>
        {isOffice && (
          <Link href="/partes/nuevo" className={buttonClass({ size: "lg" })}>
            Nuevo parte
          </Link>
        )}
      </header>

      {resume && (
        <Link href={`/partes/${resume.id}`}
          className="group flex flex-col gap-4 rounded-card bg-brand p-5 text-paper shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="min-w-0 wrap-anywhere">
            <span className="flex items-center gap-2 text-xs font-bold tracking-widest text-accent-light uppercase">
              <span className="size-2 rounded-full bg-current" /> En curso
            </span>
            <h2 className="mt-3 font-display text-2xl leading-tight font-semibold">{resume.title}</h2>
            <p className="mt-1 text-sm text-paper/85">
              {resume.clientName}{resume.projectName && ` · ${resume.projectName}`}
            </p>
          </div>
          <span className="tap flex shrink-0 items-center justify-between gap-3 rounded-control bg-accent-light px-4 py-3 font-semibold text-brand group-hover:bg-white">
            Continuar trabajo <span aria-hidden="true">→</span>
          </span>
        </Link>
      )}

      <nav
        aria-label="Filtrar por estado"
        className="chips -mx-1 flex flex-wrap gap-1.5 px-1"
      >
        <Link
          href="/partes"
          aria-current={status ? undefined : "page"}
          className={chipClass(!status)}
        >
          Todos · {total}
        </Link>
        {WORK_ORDER_STATUSES.map((value) => (
          <Link
            key={value}
            href={`/partes?estado=${value}`}
            aria-current={status === value ? "page" : undefined}
            className={chipClass(status === value)}
          >
            {workOrderStatusLabel(value)} · {countByStatus[value]}
          </Link>
        ))}
      </nav>

      {workOrders.length === 0 ? (
        <EmptyState
          title={
            isOffice || status ? "No hay partes con este filtro" : "No tienes partes aún"
          }
          description={
            status ? "Elige otro estado o vuelve a Todos." : isOffice
              ? "Crea un parte o prueba otro filtro."
              : "Cuando te asignen un trabajo aparecerá aquí."
          }
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {remaining.map((workOrder) => (
            <li key={workOrder.id}>
              <Link href={`/partes/${workOrder.id}`} className="block h-full">
                <Card className="flex h-full flex-col gap-2 p-4 wrap-anywhere transition-colors hover:bg-brand-soft/30">
                  <span className="flex flex-wrap-reverse items-start justify-between gap-3">
                    <span className="font-semibold text-ink">
                      {workOrder.title}
                    </span>
                    <StatusBadge tone={TONE[workOrder.status]}>
                      {workOrderStatusLabel(workOrder.status)}
                    </StatusBadge>
                  </span>
                  <span className="text-sm text-ink-soft">
                    {workOrder.clientName}
                    {workOrder.projectName ? ` · ${workOrder.projectName}` : ""}
                    {isOffice && (workOrder.assigneeName
                      ? ` · ${workOrder.assigneeName}`
                      : " · sin asignar")}
                  </span>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function chipClass(active: boolean) {
  return [
    "tap inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
    active
      ? "border-brand bg-brand text-paper"
      : "border-line bg-surface text-ink-soft hover:bg-brand-soft/40",
  ].join(" ");
}
