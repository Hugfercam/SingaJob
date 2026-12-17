import type { EntryLike } from "./format";

/** Lunes a las 00:00 de la semana en curso. */
export function startOfWeek(now: Date): Date {
  const start = new Date(now);
  const day = (start.getDay() + 6) % 7;

  start.setDate(start.getDate() - day);
  start.setHours(0, 0, 0, 0);

  return start;
}

export function overlappingEntries(start: Date, now: Date) {
  return {
    startedAt: { lte: now },
    OR: [{ endedAt: null }, { endedAt: { gt: start } }],
  };
}

export function durationWithin(entry: EntryLike, start: Date, end: Date) {
  const from = Math.max(start.getTime(), entry.startedAt.getTime());
  const to = Math.min(end.getTime(), (entry.endedAt ?? end).getTime());
  return Math.max(0, to - from);
}

export function weekSummary<T extends EntryLike & { userId: string }>(entries: T[], now: Date) {
  const monday = startOfWeek(now);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const days = Array.from({ length: 7 }, (_, index) => {
    const start = new Date(monday);
    start.setDate(monday.getDate() + index);
    const next = new Date(start);
    next.setDate(start.getDate() + 1);
    const end = next < now ? next : now;
    return {
      start,
      future: start > now,
      today: start.getTime() === today.getTime(),
      ms: entries.reduce((sum, entry) => sum + durationWithin(entry, start, end), 0),
    };
  });

  const rows = entries
    .filter((entry) => entry.startedAt <= now && (!entry.endedAt || entry.endedAt > today))
    .map((entry) => ({
      ...entry, fromEarlierDay: entry.startedAt < today, todayMs: durationWithin(entry, today, now),
    }));
  const present = new Set(rows.filter((row) => !row.endedAt).map((row) => row.userId));

  return {
    days, rows, present: present.size,
    todayMs: rows.reduce((sum, row) => sum + row.todayMs, 0),
    weekMs: days.reduce((sum, day) => sum + day.ms, 0),
  };
}
