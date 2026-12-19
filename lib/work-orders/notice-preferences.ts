export const events = ["IN_PROGRESS", "COMPLETED", "ASSIGNED"] as const;
export type NoticeEvent = typeof events[number];
type Channels = { bell: boolean; push: boolean };
export type Preferences = Record<NoticeEvent, Channels> & {
  agendaPush: boolean;
  quiet: { enabled: boolean; start: string; end: string; zone: string };
};

export function defaults(zone = "Europe/Madrid"): Preferences {
  return {
    agendaPush: false,
    IN_PROGRESS: { bell: true, push: true },
    COMPLETED: { bell: true, push: true },
    ASSIGNED: { bell: true, push: true },
    quiet: { enabled: false, start: "20:00", end: "08:00", zone },
  };
}

const clock = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parsePreferences(value: unknown): Preferences | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Preferences;
  const result = defaults();
  if (input.agendaPush !== undefined && typeof input.agendaPush !== "boolean") return null;
  result.agendaPush = input.agendaPush === true;
  for (const event of events) {
    const row = input[event];
    if (typeof row?.bell !== "boolean" || typeof row.push !== "boolean") return null;
    result[event] = { bell: row.bell, push: row.push };
  }
  if (!input.quiet) return null;
  const { enabled, start, end, zone } = input.quiet;
  if (typeof enabled !== "boolean" || typeof start !== "string" || typeof end !== "string" ||
      !clock.test(start) || !clock.test(end) || (enabled && start === end) ||
      typeof zone !== "string" || !zone || zone.length > 80) return null;
  try {
    new Intl.DateTimeFormat("es", { timeZone: zone });
  } catch {
    return null;
  }
  result.quiet = { enabled, start, end, zone };
  return result;
}

export function channels(value: unknown, event: NoticeEvent, now: Date) {
  const prefs = parsePreferences(value) ?? defaults();
  const row = prefs[event];
  return row.push && isSilent(prefs.quiet, now) ? { ...row, push: false } : row;
}

export function isSilent({ enabled, start, end, zone }: Preferences["quiet"], now: Date) {
  if (!enabled) return false;
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(now);
  return start < end ? time >= start && time < end : time >= start || time < end;
}
