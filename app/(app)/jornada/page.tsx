import type { Metadata } from "next";

import { ClockPanel } from "@/components/time-tracking/clock-panel";
import { Card, SectionTitle, Stat } from "@/components/ui/primitives";
import { requireSession } from "@/lib/auth/guards";
import { Role } from "@/lib/generated/prisma/client";
import { formatClock, formatDuration, isOpen, totalDurationMs } from "@/lib/time-tracking/format";
import {
  getOpenEntry,
  listClockableWorkOrders,
  listTodayEntries,
} from "@/lib/time-tracking/service";

export const metadata: Metadata = {
  title: "Jornada",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

export default async function TimePage() {
  const auth = await requireSession();
  const viewer = { role: auth.user.role, userId: auth.user.id };
  const isOffice = auth.user.role === Role.ADMIN || auth.user.role === Role.MANAGER;

  const [open, entries, workOrders] = await Promise.all([
    getOpenEntry(auth.company.id, auth.user.id),
    listTodayEntries(auth.company.id, viewer),
    listClockableWorkOrders(auth.company.id, viewer),
  ]);

  const now = new Date();
  const total = totalDurationMs(entries, now);
  const openCount = entries.filter(isOpen).length;

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl leading-tight font-semibold text-ink">
          Jornada
        </h1>
        <p className="text-sm text-ink-soft">
          {isOffice
            ? "Fichajes de hoy en la empresa."
            : "Tus fichajes de hoy."}
        </p>
      </header>

      <ClockPanel
        openEntry={
          open
            ? {
                startedAt: open.startedAt.toISOString(),
                elapsedMs: Math.max(0, now.getTime() - open.startedAt.getTime()),
              }
            : null
        }
        workOrders={workOrders}
      />

      <section className="flex flex-col gap-3">
        <SectionTitle>Hoy</SectionTitle>

        <div className="grid grid-cols-3 gap-2">
          <Stat label="Fichajes" value={entries.length} />
          <Stat label="Abiertos" value={openCount} tone={openCount > 0 ? "active" : "neutral"} />
          <Stat label="Total" value={formatDuration(total)} tone="done" />
        </div>

        {entries.length === 0 ? (
          <Card className="px-4 py-6 text-center text-sm text-ink-soft">
            Todavía no hay fichajes hoy.
          </Card>
        ) : (
          <ul className="flex flex-col gap-2">
            {entries.map((entry) => (
              <li key={entry.id}>
                <Card className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium text-ink">
                      {entry.userName}
                    </span>
                    <span className="truncate text-sm text-ink-soft">
                      {entry.workOrderTitle ?? "Sin obra concreta"}
                    </span>
                    <span className="tabular text-xs text-ink-soft">
                      {formatClock(entry.startedAt)} –{" "}
                      {entry.endedAt ? formatClock(entry.endedAt) : "en curso"}
                    </span>
                  </span>
                  <span className="tabular text-sm font-semibold text-ink">
                    {formatDuration(
                      Math.max(
                        0,
                        (entry.endedAt ?? now).getTime() - entry.startedAt.getTime(),
                      ),
                    )}
                  </span>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-ink-soft">
        El registro de jornada se conserva como parte de la actividad de la
        empresa. Solo la oficina ve los fichajes de todo el equipo.
      </p>
    </>
  );
}
