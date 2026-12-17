import type { Metadata } from "next";
import Link from "next/link";

import { ClockPanel, RefreshTime } from "@/components/time-tracking/clock-panel";
import { Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { requireSession } from "@/lib/auth/guards";
import { Role } from "@/lib/generated/prisma/client";
import { formatClock, formatDuration } from "@/lib/time-tracking/format";
import { startOfWeek, weekSummary } from "@/lib/time-tracking/period";
import { listClockableWorkOrders, listPeriodEntries } from "@/lib/time-tracking/service";

export const metadata: Metadata = { title: "Jornada" };
export const instant = false;

const fullDate = new Intl.DateTimeFormat("es-ES", { dateStyle: "full" });
const shortDate = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" });
const weekday = new Intl.DateTimeFormat("es-ES", { weekday: "short" });

export default async function TimePage() {
  const { company, user } = await requireSession();
  const viewer = { role: user.role, userId: user.id };
  const isOffice = user.role === Role.ADMIN || user.role === Role.MANAGER;
  const now = new Date();
  const [entries, workOrders] = await Promise.all([
    listPeriodEntries(company.id, viewer, startOfWeek(now), now),
    listClockableWorkOrders(company.id, viewer),
  ]);
  const { rows, days, todayMs, weekMs, present } = weekSummary(entries, now);
  const open = rows.find((row) => row.userId === user.id && !row.endedAt);
  const peak = Math.max(1, ...days.map((day) => day.ms));
  const ordered = [...rows].sort((a, b) => Number(!!a.endedAt) - Number(!!b.endedAt));

  const clock = (
    <ClockPanel
      key={open?.id ?? "closed"}
      openEntry={open ? {
        startLabel: (open.fromEarlierDay ? shortDate.format(open.startedAt) + " · " : "") + formatClock(open.startedAt),
        title: open.workOrderTitle,
        elapsedMs: now.getTime() - open.startedAt.getTime(),
      } : null}
      workOrders={workOrders}
    />
  );

  const summary = (
    <Card as="section" className="flex min-w-0 flex-col gap-4 p-panel @xl:p-6">
      <SectionTitle action={isOffice && <Link href="/equipo" className="text-sm font-medium text-brand hover:underline">Ver equipo →</Link>}>
        {isOffice ? "Jornada del equipo" : "Mi semana"}
      </SectionTitle>
      <dl className="flex flex-wrap justify-between gap-3">
        <div>
          <dt className="text-sm text-ink-soft">{isOffice ? "Con jornada abierta" : "Fichajes hoy"}</dt>
          <dd className="tabular text-2xl font-semibold text-accent-ink">{isOffice ? present : rows.length}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-soft">Horas de hoy</dt>
          <dd className="tabular text-2xl font-semibold text-brand">{formatDuration(todayMs)}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-soft">Desde el lunes</dt>
          <dd className="tabular text-2xl font-semibold text-brand">{formatDuration(weekMs)}</dd>
        </div>
      </dl>
      <figure className="@container mt-auto">
        <figcaption className="sr-only">Horas fichadas por día de esta semana</figcaption>
        <ol className="grid grid-cols-7 gap-0.5 @xs:gap-1">
          {days.map((day) => (
            <li key={day.start.getTime()} className="min-w-0 text-center text-xs">
              <span className="sr-only">{fullDate.format(day.start)} · {day.future ? "Día futuro" : formatDuration(day.ms)}</span>
              <div aria-hidden="true" className="flex h-24 items-end justify-center border-b border-line">
                <div
                  className={`relative w-1/2 max-w-8 rounded-t-sm ${day.today ? "bg-accent" : "bg-brand"}`}
                  style={{ height: day.ms ? Math.max(2, 72 * day.ms / peak) + "%" : "0%" }}
                >
                  {!day.future && (
                    <span className="tabular absolute bottom-full left-1/2 -translate-x-1/2 pb-1 text-[10px] font-medium whitespace-nowrap @xs:text-[11px] text-brand">
                      {day.ms ? Math.floor(day.ms / 3600000) + ":" + String(Math.floor(day.ms / 60000) % 60).padStart(2, "0") : "–"}
                    </span>
                  )}
                </div>
              </div>
              <span aria-hidden="true" className={`mt-2 block ${day.today ? "font-bold text-accent-ink" : "text-ink-soft"}`}>
                <span className="@xs:hidden">{day.today ? "Hoy" : ["D", "L", "M", "X", "J", "V", "S"][day.start.getDay()]}</span>
                <span className="hidden @xs:inline">{day.today ? "Hoy" : weekday.format(day.start).replace(".", "")}</span>
              </span>
            </li>
          ))}
        </ol>
      </figure>
    </Card>
  );

  return (
    <div className="@container flex flex-col gap-5 wrap-anywhere">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">Jornada</h1>
          <p className="mt-1 text-sm text-ink-soft first-letter:uppercase">{fullDate.format(now)}</p>
        </div>
        <a href="#fichajes" className="tap inline-flex items-center text-sm font-medium text-brand hover:underline">
          Ver fichajes de hoy ↓
        </a>
      </header>

      <div className={`grid grid-cols-1 gap-4 ${isOffice ? "@3xl:grid-cols-[1.4fr_1fr]" : "@3xl:grid-cols-[1fr_1.4fr]"}`}>
        {isOffice ? summary : clock}
        {isOffice ? clock : summary}
      </div>

      <section id="fichajes" className="scroll-mt-28">
        <SectionTitle action={<RefreshTime time={formatClock(now)} />}>
          {isOffice ? "Fichajes del equipo" : "Mis fichajes de hoy"} ({rows.length})
        </SectionTitle>
        <Card className="mt-3 px-panel">
          {!rows.length ? (
            <p className="py-6 text-sm text-ink-soft">{isOffice ? "Hoy todavía no hay fichajes." : "Tu primera entrada de hoy aparecerá aquí."}</p>
          ) : (
            <ul className="divide-y divide-line">
              {ordered.map((entry) => (
                <li key={entry.id} className="grid grid-cols-1 items-center gap-2 py-4 @2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] @2xl:gap-4">
                  <div className="min-w-0">
                    {isOffice && (entry.userActive ? (
                      <Link href={`/equipo/${entry.userId}`} className="font-semibold text-brand hover:underline">{entry.userName}</Link>
                    ) : <p className="font-semibold text-brand">{entry.userName}</p>)}
                    <p className={isOffice ? "text-sm text-ink-soft" : "font-semibold text-brand"}>
                      {entry.workOrderTitle ?? "Sin parte asociado"}
                    </p>
                  </div>
                  <div className="tabular flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                    {entry.fromEarlierDay && shortDate.format(entry.startedAt)} {formatClock(entry.startedAt)}
                    <span aria-hidden="true">→</span>
                    {entry.endedAt ? formatClock(entry.endedAt) : <StatusBadge tone="done">En curso</StatusBadge>}
                  </div>
                  <p className="tabular font-semibold text-brand @2xl:text-right">
                    {formatDuration(entry.todayMs)}{entry.fromEarlierDay && " hoy"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <p className="mt-3 text-xs text-ink-soft">
          El registro se conserva en la empresa. Solo la oficina puede consultar los fichajes de todo el equipo.
        </p>
      </section>
    </div>
  );
}
