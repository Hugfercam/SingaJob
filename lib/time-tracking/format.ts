/**
 * Cálculos de jornada.
 *
 * Separados de la base de datos para poder probarlos: durar, sumar y saber si
 * una jornada sigue abierta no depende de Prisma.
 */

export type EntryLike = {
  startedAt: Date;
  endedAt: Date | null;
};

/** Milisegundos trabajados. Una jornada abierta cuenta hasta `now`. */
export function entryDurationMs(entry: EntryLike, now: Date = new Date()): number {
  const end = entry.endedAt ?? now;
  const ms = end.getTime() - entry.startedAt.getTime();

  return ms > 0 ? ms : 0;
}

export function isOpen(entry: EntryLike): boolean {
  return entry.endedAt === null;
}

/**
 * Horas y minutos en formato corto: `7 h 25 min`. No se muestran segundos
 * porque una jornada no se lee así.
 */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

/** Suma en milisegundos, con la jornada abierta contando hasta `now`. */
export function totalDurationMs(entries: EntryLike[], now: Date = new Date()): number {
  return entries.reduce((sum, entry) => sum + entryDurationMs(entry, now), 0);
}

/** `08:15`, en la zona del navegador del usuario que mira. */
export function formatClock(date: Date): string {
  return new Intl.DateTimeFormat("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
