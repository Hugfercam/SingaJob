import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { followUpDate, madridDay } from "./domain";

export type AgendaParams = { fecha?: string; vista?: string; responsable?: string };

export function shiftDay(day: string, delta: number) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function agendaPeriod(params: AgendaParams, now: Date) {
  const today = madridDay.format(now);
  const day = typeof params.fecha === "string" && followUpDate(params.fecha) &&
    params.fecha >= "1001-01-01" && params.fecha < "9999-01-01" ? params.fecha : today;
  const monday = shiftDay(day, -((new Date(day).getUTCDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(monday, i));
  const daily = params.vista === "dia";
  return { today, day, week, daily, days: daily ? [day] : week };
}

export async function getAgenda(companyId: string, userId: string, params: AgendaParams, now = new Date()) {
  const period = agendaPeriod(params, now);
  const scope = tenantScope(companyId);
  const db = getPrisma();
  const [owners, clients] = await Promise.all([
    db.user.findMany({ where: { ...scope, active: true }, select: { id: true, name: true, role: true }, orderBy: { name: "asc" } }),
    db.client.findMany({
      where: scope,
      select: {
        id: true, name: true, ownerId: true, phone: true, contactPhone: true, contactName: true,
        nextFollowUpAt: true, followUpKind: true, updatedAt: true,
      },
      orderBy: [{ nextFollowUpAt: "asc" }, { name: "asc" }, { id: "asc" }],
    }),
  ]);

  const value = params.responsable;
  const filter = value === "yo" || value === "sin" || owners.some(o => o.id === value) ? value : "";
  const names = new Map(owners.map(o => [o.id, o.name]));
  const scheduled = clients.flatMap(c => {
    if (!c.nextFollowUpAt) return [];
    if (filter && c.ownerId !== (filter === "yo" ? userId : filter === "sin" ? null : filter)) return [];
    return [{ ...c, date: madridDay.format(c.nextFollowUpAt),
      owner: c.ownerId ? names.get(c.ownerId) ?? "Responsable inactivo" : "Sin responsable" }];
  });
  const overdue = scheduled.filter(c => c.date < period.today);
  return {
    ...period, owners, clients, filter, overdue,
    outside: overdue.filter(c => !period.days.includes(c.date)),
    byDay: period.week.map(day => ({ day, rows: scheduled.filter(c => c.date === day) })),
    dueToday: scheduled.filter(c => c.date === period.today).length,
  };
}
