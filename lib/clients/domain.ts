import type {
  ClientNoteKind,
  ClientStatus,
  ClientType,
} from "@/lib/generated/prisma/client";

import type { Tone } from "@/components/ui/primitives";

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

const MAX_TAGS = 10;
const MAX_TAG_LENGTH = 24;

/**
 * Convierte «urgente, comunidad,  repetido » en etiquetas limpias.
 * Sin repetidas y con límite, para que el campo no se convierta en un texto
 * libre inmanejable.
 */
export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const raw of input.split(",")) {
    const tag = raw.trim().replace(/\s+/g, " ").slice(0, MAX_TAG_LENGTH);

    if (tag.length === 0) {
      continue;
    }

    const key = tag.toLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    tags.push(tag);

    if (tags.length >= MAX_TAGS) {
      break;
    }
  }

  return tags;
}

/**
 * Enlace de WhatsApp a partir de un teléfono español.
 *
 * Se queda solo con los dígitos y añade el prefijo del país si falta: un
 * teléfono con espacios o guiones no sirve en `wa.me`.
 */
export function whatsappLink(phone: string | null): string | null {
  if (!phone) {
    return null;
  }

  let digits = phone.replace(/[^\d]/g, "");

  if (digits.length === 0) {
    return null;
  }

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  // Número español de nueve cifras sin prefijo.
  if (digits.length === 9) {
    digits = `34${digits}`;
  }

  return digits.length >= 10 ? `https://wa.me/${digits}` : null;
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
  if (client.nextFollowUpAt && client.nextFollowUpAt.getTime() <= now.getTime()) {
    return "Seguimiento vencido";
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
  if (client.nextFollowUpAt && client.nextFollowUpAt.getTime() <= now.getTime()) {
    const days = daysSince(client.nextFollowUpAt, now) ?? 0;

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
