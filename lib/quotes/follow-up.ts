import { followUpDays, madridDay } from "@/lib/clients/domain";
import type { QuoteStatus } from "@/lib/generated/prisma/client";

type Candidate = {
  status: QuoteStatus;
  sentAt: Date | null;
  validUntil: Date | null;
  convertedWorkOrderId: string | null;
  followUps: { occurredAt: Date }[];
};

export const reasons = {
  expiring: "Próximo a vencer",
  waiting: "Sin respuesta",
  expired: "Recuperable",
};
export type Reason = keyof typeof reasons;

export function canFollowUp(q: Pick<Candidate, "status" | "sentAt" | "convertedWorkOrderId">) {
  return !!q.sentAt && !q.convertedWorkOrderId && (q.status === "SENT" || q.status === "EXPIRED");
}

// La validez es la fecha escrita en el documento. Se guarda al final del día
// y convertirla a hora peninsular podría desplazarla al día siguiente.
export function validityDays(date: Date, now: Date) {
  return (Date.parse(date.toISOString().slice(0, 10)) - Date.parse(madridDay.format(now))) / 86400000;
}

export function followUpReason(q: Candidate, now: Date) {
  if (!canFollowUp(q) || !q.sentAt || q.sentAt > now) return null;
  const last = q.followUps[0]?.occurredAt;
  if (last && followUpDays(last, now) < 7) return null;
  const remaining = q.validUntil ? validityDays(q.validUntil, now) : null;
  if (remaining !== null && remaining < 0) {
    if (remaining < -30) return null;
    return { reason: "expired" as const, label: `Caducó hace ${-remaining} ${remaining === -1 ? "día" : "días"}` };
  }
  if (q.status === "EXPIRED") return null;
  if (remaining !== null && remaining <= 3) {
    return { reason: "expiring" as const,
      label: remaining === 0 ? "Vence hoy" : remaining === 1 ? "Vence mañana" : `Vence en ${remaining} días` };
  }
  const elapsed = followUpDays(q.sentAt, now);
  return elapsed >= 7 ? { reason: "waiting" as const, label: `${elapsed} días desde el envío` } : null;
}

export function draftMessage(company: string, name: string, number: string, title: string, reason: Reason) {
  const opening = `Hola, ${name}. Te escribo de ${company} por el presupuesto ${number} para «${title}».`;
  const question = {
    waiting: "¿Has podido revisarlo? Si tienes alguna duda, podemos comentarla cuando te venga bien.",
    expiring: "El plazo de validez está a punto de terminar. ¿Te gustaría que repasáramos algún detalle antes de que venza?",
    expired: "El plazo de validez ha terminado. Si aún te interesa el trabajo, podemos revisar las condiciones y preparar una propuesta actualizada.",
  };
  return opening + "\n\n" + question[reason] + "\n\nMuchas gracias.";
}
