import type {
  ClientNoteKind,
  ClientStatus,
  ClientType,
} from "@/lib/generated/prisma/client";

import type { Tone } from "@/components/ui/primitives";

export const madridDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" });

export function followUpDate(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < "1000-01-01") return null;
  const date = new Date(day + "T09:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day ? date : null;
}

export function followUpType(kind: string | null) {
  return kind === "CALL" ? "Llamada" : kind === "VISIT" ? "Visita" : "Seguimiento";
}
const madridHour = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid", hour: "2-digit", hourCycle: "h23",
});

// El formulario pide una fecha. Comparar días de calendario evita que las
// 09:00 de almacenamiento y los días de 23 o 25 horas alteren el aviso.
export function followUpDays(date: Date, now: Date) {
  return (Date.parse(madridDay.format(now)) - Date.parse(madridDay.format(date))) / 86_400_000;
}

export function nextMadridMidnight(now: Date) {
  // A las 20 UTC sigue siendo el mismo día y ya ha pasado el cambio horario.
  const evening = new Date(madridDay.format(now) + "T20:00:00Z");
  return new Date(evening.getTime() + (24 - Number(madridHour.format(evening))) * 3_600_000);
}

/**
 * Reglas de presentación y validación del CRM de clientes.
 *
 * Sin base de datos: se pueden probar con Vitest.
 */

export const CLIENT_STATUSES: ClientStatus[] = [
  "POTENTIAL",
  "ACTIVE",
  "INACTIVE",
  "LOST",
];

export const CLIENT_TYPES: ClientType[] = [
  "PARTICULAR",
  "COMPANY",
  "COMMUNITY",
  "ADMIN",
];

export const NOTE_KINDS: ClientNoteKind[] = [
  "NOTE",
  "CALL",
  "VISIT",
  "EMAIL",
  "WHATSAPP",
];

const STATUS_LABELS: Record<ClientStatus, string> = {
  POTENTIAL: "Potencial",
  ACTIVE: "Activo",
  INACTIVE: "Inactivo",
  LOST: "Perdido",
};

const STATUS_TONES: Record<ClientStatus, Tone> = {
  POTENTIAL: "neutral",
  ACTIVE: "active",
  INACTIVE: "neutral",
  LOST: "danger",
};

const TYPE_LABELS: Record<ClientType, string> = {
  PARTICULAR: "Particular",
  COMPANY: "Empresa",
  COMMUNITY: "Comunidad",
  ADMIN: "Administrador de fincas",
};

const NOTE_LABELS: Record<ClientNoteKind, string> = {
  NOTE: "Nota",
  CALL: "Llamada",
  VISIT: "Visita",
  EMAIL: "Correo",
  WHATSAPP: "WhatsApp",
};

export { parseTags } from "@/lib/domain/tags";
export { whatsappLink } from "@/lib/domain/phone";

export function isClientStatus(value: string): value is ClientStatus {
  return (CLIENT_STATUSES as string[]).includes(value);
}

export function isClientType(value: string): value is ClientType {
  return (CLIENT_TYPES as string[]).includes(value);
}

export function isNoteKind(value: string): value is ClientNoteKind {
  return (NOTE_KINDS as string[]).includes(value);
}

export function clientStatusLabel(status: ClientStatus): string {
  return STATUS_LABELS[status];
}

export function clientStatusTone(status: ClientStatus): Tone {
  return STATUS_TONES[status];
}

export function clientTypeLabel(type: ClientType): string {
  return TYPE_LABELS[type];
}

export function noteKindLabel(kind: ClientNoteKind): string {
  return NOTE_LABELS[kind];
}

/** Días desde la última vez que se habló con el cliente. */
export function daysSince(date: Date | null, now: Date = new Date()): number | null {
  if (!date) {
    return null;
  }

  const diff = now.getTime() - date.getTime();

  return diff < 0 ? 0 : Math.floor(diff / 86_400_000);
}

/**
 * Aviso de seguimiento: un cliente activo sin contacto hace más de 30 días, o
 * con seguimiento vencido.
 */
export function followUpLabel(
  client: {
    status: ClientStatus;
    lastContactAt: Date | null;
    nextFollowUpAt: Date | null;
  },
  now: Date = new Date(),
): string | null {
  if (client.nextFollowUpAt) {
    const days = followUpDays(client.nextFollowUpAt, now);
    if (days >= 0) return days === 0 ? "Seguimiento para hoy" : "Seguimiento vencido";
  }

  const days = daysSince(client.lastContactAt, now);

  if (client.status === "ACTIVE" && days !== null && days > 30) {
    return `Sin contacto hace ${days} días`;
  }

  return null;
}
export type AttentionReason = {
  /** Texto que se muestra, ya con los días. */
  label: string;
  /** Menor es más urgente: así se ordena la lista. */
  priority: number;
};

const STALE_ACTIVE_DAYS = 30;
const COLD_POTENTIAL_DAYS = 15;

/**
 * Motivo por el que un cliente pide acción hoy.
 *
 * Una sola razón por cliente, la más urgente, para que la lista no repita el
 * mismo nombre tres veces. Devuelve `null` si no hay nada que hacer.
 */
export function attentionReason(
  client: {
    status: ClientStatus;
    lastContactAt: Date | null;
    nextFollowUpAt: Date | null;
    createdAt?: Date;
  },
  now: Date = new Date(),
): AttentionReason | null {
  const daysLate = client.nextFollowUpAt && followUpDays(client.nextFollowUpAt, now);
  if (daysLate !== null && daysLate >= 0) {
    const days = daysLate;

    return {
      label:
        days === 0
          ? "Seguimiento para hoy"
          : `Seguimiento vencido hace ${days} ${days === 1 ? "día" : "días"}`,
      priority: 0,
    };
  }

  const days = daysSince(client.lastContactAt, now);

  if (client.status === "ACTIVE" && days !== null && days > STALE_ACTIVE_DAYS) {
    return { label: `Sin contacto hace ${days} días`, priority: 1 };
  }

  if (client.status === "POTENTIAL") {
    const since = client.lastContactAt ?? client.createdAt ?? null;
    const idle = daysSince(since, now);

    if (idle !== null && idle > COLD_POTENTIAL_DAYS) {
      return {
        label:
          client.lastContactAt === null
            ? `Potencial sin actividad desde hace ${idle} días`
            : `Potencial sin contacto hace ${idle} días`,
        priority: 2,
      };
    }
  }

  return null;
}

/** Los clientes que piden acción, ordenados por urgencia. */
export function sortByAttention<
  T extends {
    name: string;
    lastContactAt: Date | null;
    nextFollowUpAt: Date | null;
    status: ClientStatus;
  },
>(
  clients: T[],
  now: Date = new Date(),
): { client: T; reason: AttentionReason }[] {
  const withReason: { client: T; reason: AttentionReason }[] = [];

  for (const client of clients) {
    const reason = attentionReason(client, now);

    if (reason) {
      withReason.push({ client, reason });
    }
  }

  return withReason.sort(
    (a, b) =>
      a.reason.priority - b.reason.priority ||
      a.client.name.localeCompare(b.client.name),
  );
}
