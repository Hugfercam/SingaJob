import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { quoteScope } from "./scope";
import type { LineKind, QuoteStatus } from "@/lib/generated/prisma/client";
import { lineTotalCents } from "@/lib/work-orders/money";

import { formatQuoteNumber, isQuoteExpired, quoteTotals } from "./domain";

export type QuoteListItem = {
  id: string;
  number: string;
  title: string;
  clientName: string;
  projectName: string | null;
  convertedWorkOrderId: string | null;
  sentAt: Date | null;
  decidedAt: Date | null;
  status: QuoteStatus;
  validUntil: Date | null;
  totalCents: number;
  expired: boolean;
  createdAt: Date;
};

/** Presupuestos de la empresa, con su total ya calculado. */
export async function listQuotes(
  companyId: string,
  status?: QuoteStatus,
  clientId?: string,
  projectId?: string,
): Promise<QuoteListItem[]> {
  const rows = await getPrisma().quote.findMany({
    where: {
      ...quoteScope(companyId),
      clientId,
      projectId,
      ...(status ? { status } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      number: true,
      title: true,
      status: true,
      validUntil: true,
      taxRate: true,
      sentAt: true,
      decidedAt: true,
      createdAt: true,
      client: { select: { name: true } },
      project: { select: { name: true } },
      convertedWorkOrderId: true,
      lines: { select: { quantity: true, unitPriceCents: true } },
    },
  });

  const now = new Date();

  return rows.map((row) => ({
    id: row.id,
    number: row.number,
    sentAt: row.sentAt,
    decidedAt: row.decidedAt,
    title: row.title,
    clientName: row.client.name,
    projectName: row.project?.name ?? null,
    convertedWorkOrderId: row.convertedWorkOrderId,
    status: row.status,
    validUntil: row.validUntil,
    totalCents: quoteTotals(row.lines, row.taxRate).totalCents,
    expired: isQuoteExpired(row, now),
    createdAt: row.createdAt,
  }));
}

export type QuoteLineRow = {
  id: string;
  kind: LineKind;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
};

export type QuoteDetail = {
  id: string;
  number: string;
  title: string;
  status: QuoteStatus;
  clientId: string;
  clientName: string;
  clientEmail: string | null;
  contactName: string | null;
  contactPhone: string | null;
  clientPhone: string | null;
  followUps: { id: string; occurredAt: Date; kind: import("@/lib/generated/prisma/client").ClientNoteKind; body: string }[];
  projectId: string | null;
  projectName: string | null;
  validUntil: Date | null;
  taxRate: number;
  notes: string | null;
  terms: string | null;
  sentAt: Date | null;
  decidedAt: Date | null;
  convertedWorkOrderId: string | null;
  createdAt: Date;
  expired: boolean;
  lines: QuoteLineRow[];
  totals: { subtotalCents: number; taxCents: number; totalCents: number };
};

export async function getQuoteDetail(
  companyId: string,
  quoteId: string,
): Promise<QuoteDetail | null> {
  const quote = await getPrisma().quote.findFirst({
    where: { id: quoteId, ...quoteScope(companyId) },
    select: {
      id: true,
      number: true,
      title: true,
      status: true,
      clientId: true,
      validUntil: true,
      taxRate: true,
      notes: true,
      terms: true,
      sentAt: true,
      decidedAt: true,
      convertedWorkOrderId: true,
      createdAt: true,
      client: { select: { name: true, email: true, contactName: true, contactPhone: true, phone: true } },
      followUps: {
        where: tenantScope(companyId),
        orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
        select: { id: true, occurredAt: true, kind: true, body: true },
      },
      project: { select: { id: true, name: true } },
      lines: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          kind: true,
          description: true,
          quantity: true,
          unitPriceCents: true,
        },
      },
    },
  });

  if (!quote) {
    return null;
  }

  return {
    ...quote,
    clientName: quote.client.name,
    clientEmail: quote.client.email,
    contactName: quote.client.contactName,
    contactPhone: quote.client.contactPhone,
    clientPhone: quote.client.phone,
    projectName: quote.project?.name ?? null,
    projectId: quote.project?.id ?? null,
    expired: isQuoteExpired(quote, new Date()),
    lines: quote.lines.map((line) => ({
      ...line,
      totalCents: lineTotalCents(line.quantity, line.unitPriceCents),
    })),
    totals: quoteTotals(quote.lines, quote.taxRate),
  };
}

/**
 * Siguiente número correlativo del año, por empresa.
 *
 * Se calcula contando los del año: es suficiente para este volumen y evita una
 * tabla de contadores.
 */
export async function nextQuoteNumber(companyId: string): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `${year}-`;

  const count = await getPrisma().quote.count({
    where: {
      ...tenantScope(companyId),
      number: { startsWith: prefix },
    },
  });

  return formatQuoteNumber(year, count + 1);
}

/** Obras del cliente, para elegir al crear el presupuesto. */
export async function listProjectsForClient(
  companyId: string,
  clientId: string,
) {
  return getPrisma().project.findMany({
    where: { ...tenantScope(companyId), clientId },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true },
  });
}
