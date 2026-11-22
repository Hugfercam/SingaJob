import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { QuoteActions } from "@/components/quotes/quote-actions";
import { QuoteLineForm } from "@/components/quotes/quote-line-form";
import { buttonClass, Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { convertQuoteToWorkOrder, removeQuoteLine, setQuoteStatus } from "@/lib/quotes/actions";
import { isQuoteEditable, quoteStatusLabel, quoteStatusTone } from "@/lib/quotes/domain";
import { getQuoteDetail } from "@/lib/quotes/queries";
import { Role } from "@/lib/generated/prisma/client";
import { formatCents, formatQuantity } from "@/lib/work-orders/money";

export const metadata: Metadata = {
  title: "Presupuesto",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default async function QuoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const { id } = await params;
  const quote = await getQuoteDetail(company.id, id);

  if (!quote) {
    notFound();
  }

  const editable = isQuoteEditable(quote.status);

  return (
    <>
      <header className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
              Presupuesto {quote.number}
            </p>
            <h1 className="font-display text-2xl leading-tight font-semibold text-ink">
              {quote.title}
            </h1>
          </div>
          <StatusBadge tone={quote.expired ? "danger" : quoteStatusTone(quote.status)}>
            {quote.expired ? "Caducado" : quoteStatusLabel(quote.status)}
          </StatusBadge>
        </div>

        <p className="text-sm text-ink-soft">
          <Link href={`/clientes/${quote.clientId}`} className="font-medium text-brand underline underline-offset-4">
            {quote.clientName}
          </Link>
          {quote.projectName ? ` · ${quote.projectName}` : ""}
        </p>

        <p className="text-xs text-ink-soft">
          {quote.validUntil
            ? `Válido hasta ${dateFormat.format(quote.validUntil)}`
            : "Sin fecha de validez"}
          {" · IVA "}
          {quote.taxRate}%
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <SectionTitle>Líneas</SectionTitle>

        {quote.lines.length === 0 ? (
          <p className="text-sm text-ink-soft">
            Sin líneas todavía. Añade la primera abajo.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {quote.lines.map((line) => (
              <li key={line.id} className="flex items-start justify-between gap-3 py-2">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium text-ink">
                    {line.description}
                  </span>
                  <span className="tabular text-xs text-ink-soft">
                    {line.kind === "LABOR" ? "Mano de obra" : "Material"} ·{" "}
                    {formatQuantity(line.quantity)} × {formatCents(line.unitPriceCents)}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="tabular text-sm font-semibold text-ink">
                    {formatCents(line.totalCents)}
                  </span>
                  {editable ? (
                    <form action={removeQuoteLine}>
                      <input type="hidden" name="quoteId" value={quote.id} />
                      <input type="hidden" name="lineId" value={line.id} />
                      <button
                        type="submit"
                        className="text-xs font-medium text-danger underline underline-offset-2"
                      >
                        Quitar
                      </button>
                    </form>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}

        <Card className="flex flex-col gap-1 px-4 py-3 text-sm">
          <span className="tabular flex justify-between text-ink-soft">
            <span>Subtotal</span>
            <span>{formatCents(quote.totals.subtotalCents)}</span>
          </span>
          <span className="tabular flex justify-between text-ink-soft">
            <span>IVA ({quote.taxRate}%)</span>
            <span>{formatCents(quote.totals.taxCents)}</span>
          </span>
          <span className="tabular flex justify-between border-t border-line pt-1 text-base font-semibold text-ink">
            <span>Total</span>
            <span>{formatCents(quote.totals.totalCents)}</span>
          </span>
        </Card>

        {editable ? <QuoteLineForm quoteId={quote.id} /> : null}
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>Documento</SectionTitle>
        <QuoteActions
          quoteId={quote.id}
          clientEmail={quote.clientEmail}
          disabled={!editable}
        />
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>Estado</SectionTitle>

        <div className="flex flex-wrap gap-2">
          {quote.status === "DRAFT" ? (
            <form action={setQuoteStatus}>
              <input type="hidden" name="quoteId" value={quote.id} />
              <input type="hidden" name="status" value="SENT" />
              <button type="submit" className={buttonClass({ variant: "secondary", size: "sm" })}>
                Marcar enviado
              </button>
            </form>
          ) : null}

          {quote.status === "DRAFT" || quote.status === "SENT" ? (
            <>
              <form action={setQuoteStatus}>
                <input type="hidden" name="quoteId" value={quote.id} />
                <input type="hidden" name="status" value="ACCEPTED" />
                <button type="submit" className={buttonClass({ size: "sm" })}>
                  Aceptado por el cliente
                </button>
              </form>
              <form action={setQuoteStatus}>
                <input type="hidden" name="quoteId" value={quote.id} />
                <input type="hidden" name="status" value="REJECTED" />
                <button
                  type="submit"
                  className={buttonClass({ variant: "secondary", size: "sm" })}
                >
                  Rechazado
                </button>
              </form>
            </>
          ) : null}
        </div>

        {quote.convertedWorkOrderId ? (
          <p className="text-sm text-ink-soft">
            Convertido en parte.{" "}
            <Link
              href={`/partes/${quote.convertedWorkOrderId}`}
              className="font-medium text-brand underline underline-offset-4"
            >
              Abrir el parte
            </Link>
          </p>
        ) : quote.status === "ACCEPTED" ? (
          <form action={convertQuoteToWorkOrder}>
            <input type="hidden" name="quoteId" value={quote.id} />
            <button type="submit" className={buttonClass({ size: "lg", className: "w-full" })}>
              Convertir en parte de trabajo
            </button>
          </form>
        ) : (
          <p className="text-xs text-ink-soft">
            Cuando el cliente lo acepte, se convierte en parte con las mismas
            líneas.
          </p>
        )}
      </section>

      <Link
        href="/presupuestos"
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a presupuestos
      </Link>
    </>
  );
}
