import { issuerSelect } from "./brand";
import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { quoteTotals } from "@/lib/quotes/domain";
import { formatCents, formatQuantity } from "@/lib/work-orders/money";

import type { QuotePdfData } from "./quote";

export type BuiltQuote = {
  data: QuotePdfData;
  fileName: string;
  clientName: string;
  clientEmail: string | null;
  status: string;
};

/**
 * Prepara el presupuesto para PDF o para enviarlo por correo.
 *
 * Los importes se calculan aquí desde las líneas, igual que en la pantalla: si
 * se recalcularan en otro sitio, el papel y la web podrían no coincidir.
 */
export async function buildQuote({
  companyId,
  quoteId,
}: {
  companyId: string;
  quoteId: string;
}): Promise<BuiltQuote | null> {
  const quote = await getPrisma().quote.findFirst({
    where: { id: quoteId, ...tenantScope(companyId) },
    select: {
      id: true,
      number: true,
      title: true,
      thanks: true,
      footer: true,
      status: true,
      validUntil: true,
      taxRate: true,
      notes: true,
      terms: true,
      createdAt: true,
      client: {
        select: { name: true, email: true, address: true, nif: true },
      },
      project: { select: { name: true } },
      company: {
        select: issuerSelect,
      },
      lines: {
        orderBy: { createdAt: "asc" },
        select: {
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

  const totals = quoteTotals(quote.lines, quote.taxRate);

  const safeName = `${quote.number}-${quote.title}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

  return {
    data: {
      thanks: quote.thanks,
      footer: quote.footer,
      brand: quote.company.brand,
      companyName: quote.company.name,
      companyCif: quote.company.cif,
      companyAddress: quote.company.address,
      companyPhone: quote.company.phone,
      number: quote.number,
      title: quote.title,
      date: quote.createdAt,
      validUntil: quote.validUntil,
      clientName: quote.client.name,
      clientAddress: quote.client.address,
      clientNif: quote.client.nif,
      projectName: quote.project?.name ?? null,
      lines: quote.lines.map((line) => ({
        description: line.description,
        kind: line.kind === "LABOR" ? "Mano de obra" : "Material",
        quantity: formatQuantity(line.quantity),
        unitPrice: formatCents(line.unitPriceCents),
        total: formatCents(
          Math.round(line.quantity * line.unitPriceCents),
        ),
      })),
      subtotal: formatCents(totals.subtotalCents),
      taxRate: quote.taxRate,
      tax: formatCents(totals.taxCents),
      total: formatCents(totals.totalCents),
      notes: quote.notes,
      terms: quote.terms,
      generatedAt: new Date(),
    },
    fileName: `presupuesto-${safeName || quote.number}.pdf`,
    clientName: quote.client.name,
    clientEmail: quote.client.email,
    status: quote.status,
  };
}
