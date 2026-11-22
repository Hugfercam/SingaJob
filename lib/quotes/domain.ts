import type { QuoteStatus } from "@/lib/generated/prisma/client";
import type { Tone } from "@/components/ui/primitives";

import { lineTotalCents, sumCents } from "@/lib/work-orders/money";

/**
 * Reglas de presupuestos sin base de datos: estados, totales y caducidad.
 */

export const QUOTE_STATUSES: QuoteStatus[] = [
  "DRAFT",
  "SENT",
  "ACCEPTED",
  "REJECTED",
  "EXPIRED",
];

const LABELS: Record<QuoteStatus, string> = {
  DRAFT: "Borrador",
  SENT: "Enviado",
  ACCEPTED: "Aceptado",
  REJECTED: "Rechazado",
  EXPIRED: "Caducado",
};

const TONES: Record<QuoteStatus, Tone> = {
  DRAFT: "neutral",
  SENT: "active",
  ACCEPTED: "done",
  REJECTED: "danger",
  EXPIRED: "neutral",
};

export function isQuoteStatus(value: string): value is QuoteStatus {
  return (QUOTE_STATUSES as string[]).includes(value);
}

export function quoteStatusLabel(status: QuoteStatus): string {
  return LABELS[status];
}

export function quoteStatusTone(status: QuoteStatus): Tone {
  return TONES[status];
}

/** Estados en los que el presupuesto todavía se puede editar. */
export function isQuoteEditable(status: QuoteStatus): boolean {
  return status === "DRAFT" || status === "SENT";
}

export type QuoteTotals = {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
};

/**
 * Subtotal, IVA y total.
 *
 * El IVA se aplica sobre el subtotal y se redondea al céntimo; guardar el
 * porcentaje por presupuesto permite el 0 % o el 4 % sin tocar código.
 */
export function quoteTotals(
  lines: { quantity: number; unitPriceCents: number }[],
  taxRate: number,
): QuoteTotals {
  const subtotalCents = sumCents(
    lines.map((line) => lineTotalCents(line.quantity, line.unitPriceCents)),
  );

  const rate = Math.min(100, Math.max(0, Math.round(taxRate)));
  const taxCents = Math.round((subtotalCents * rate) / 100);

  return {
    subtotalCents,
    taxCents,
    totalCents: subtotalCents + taxCents,
  };
}

/**
 * Un presupuesto caduca solo si sigue pendiente de respuesta.
 *
 * Uno ya aceptado no caduca: la fecha era para decidir, no para perder el
 * acuerdo.
 */
export function isQuoteExpired(
  quote: { status: QuoteStatus; validUntil: Date | null },
  now: Date = new Date(),
): boolean {
  if (!quote.validUntil) {
    return false;
  }

  if (quote.status !== "DRAFT" && quote.status !== "SENT") {
    return false;
  }

  return quote.validUntil.getTime() < now.getTime();
}

/** Correlativo legible: «2026-001». */
export function formatQuoteNumber(year: number, sequence: number): string {
  return `${year}-${String(sequence).padStart(3, "0")}`;
}
