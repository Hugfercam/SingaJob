import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { QuoteActions } from "@/components/quotes/quote-actions";
import { QuoteFollowUp } from "@/components/quotes/quote-follow-up";
import { canFollowUp } from "@/lib/quotes/follow-up";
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
    <div className="@container flex flex-col gap-5 wrap-anywhere">
      <Link href="/presupuestos" className="self-start text-sm font-medium text-brand hover:underline">‹ Presupuestos</Link>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <p className="text-xs font-semibold tracking-widest text-accent-ink uppercase">
              Presupuesto {quote.number}
            </p>
            <h1 className="font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">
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
          {quote.projectName && (
            <> · {quote.projectId ? (
              <Link className="font-medium text-brand underline underline-offset-4" href={`/clientes/${quote.clientId}/obras/${quote.projectId}`}>
                {quote.projectName}
              </Link>
            ) : quote.projectName}</>
          )}
        </p>

        <p className="text-xs text-ink-soft">
          Alta el {dateFormat.format(quote.createdAt)} · {quote.validUntil
            ? `Válido hasta ${dateFormat.format(quote.validUntil)}`
            : "Sin fecha de validez"}
          {" · IVA "}
          {quote.taxRate}%
        </p>
        <div className="flex flex-wrap gap-3">
          <a href="#documento" className="tap inline-flex items-center text-sm font-medium text-brand underline @3xl:hidden">Total y PDF ↓</a>
          {(canFollowUp(quote) || !!quote.followUps.length) &&
            <a href="#seguimiento" className="tap inline-flex items-center text-sm font-medium text-brand underline">Seguimiento comercial ↓</a>}
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 @3xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card as="section" className="flex min-w-0 flex-col gap-3 p-panel">
          <SectionTitle>Conceptos ({quote.lines.length})</SectionTitle>

          {quote.lines.length === 0 ? (
            <p className="text-sm text-ink-soft">
              {editable ? "Añade el primer material o trabajo." : "Sin conceptos registrados."}
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {quote.lines.map((line) => (
                <li key={line.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="font-medium text-brand">
                      {line.description}
                    </span>
                    <span className="tabular text-xs text-ink-soft">
                      {line.kind === "LABOR" ? "Mano de obra" : "Material"} ·{" "}
                      {formatQuantity(line.quantity)} × {formatCents(line.unitPriceCents)}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-3">
                    <span className="tabular text-sm font-semibold text-ink">
                      {formatCents(line.totalCents)}
                    </span>
                    {editable ? (
                      <form action={removeQuoteLine}>
                        <input type="hidden" name="quoteId" value={quote.id} />
                        <input type="hidden" name="lineId" value={line.id} />
                        <button
                          type="submit"
                          aria-label={"Quitar " + line.description}
                          className="tap text-xs font-medium text-danger underline underline-offset-2"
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

          {editable && <QuoteLineForm quoteId={quote.id} />}
          {quote.notes && <p className="border-t border-line pt-3 text-sm whitespace-pre-line">{quote.notes}</p>}
          {quote.terms && <p className="text-sm whitespace-pre-line text-ink-soft">{quote.terms}</p>}
        </Card>
        <aside id="documento" className="grid min-w-0 scroll-mt-28 grid-cols-1 gap-4">
          <Card className="flex flex-col gap-2 bg-brand! p-panel text-sm text-paper">
            <span className="tabular flex flex-wrap justify-between gap-2">
              <span>Subtotal</span>
              <span>{formatCents(quote.totals.subtotalCents)}</span>
            </span>
            <span className="tabular flex flex-wrap justify-between gap-2">
              <span>IVA ({quote.taxRate}%)</span>
              <span>{formatCents(quote.totals.taxCents)}</span>
            </span>
            <span className="tabular flex flex-wrap items-baseline justify-between gap-2 border-t border-paper/30 pt-3 text-xl font-semibold">
              <span>Total</span>
              <span>{formatCents(quote.totals.totalCents)}</span>
            </span>
          </Card>
          <Card as="section" className="flex min-w-0 flex-col gap-3 p-panel">
            <SectionTitle>Documento</SectionTitle>
            <QuoteActions
              quoteId={quote.id}
              clientEmail={quote.clientEmail}
              disabled={!editable}
            />
          </Card>

          <Card as="section" className="flex min-w-0 flex-col gap-3 p-panel">
            <SectionTitle>Seguimiento</SectionTitle>
            <ol className="flex flex-col gap-2 text-sm text-ink-soft">
              <li>Creado · {dateFormat.format(quote.createdAt)}</li>
              {quote.sentAt && <li>Enviado · {dateFormat.format(quote.sentAt)}</li>}
              {quote.decidedAt && (quote.status === "ACCEPTED" || quote.status === "REJECTED") && (
                <li>{quoteStatusLabel(quote.status)} · {dateFormat.format(quote.decidedAt)}</li>
              )}
            </ol>
            {quote.expired && <p className="text-sm font-medium text-danger">La fecha de validez ha pasado.</p>}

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
              <p className="rounded-control bg-accent-soft p-3 text-sm text-accent-ink">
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
              editable && <p className="text-xs text-ink-soft">Cuando lo acepten, podrás crear un parte con estos conceptos.</p>
            )}
          </Card>
        </aside>
      </div>
      <QuoteFollowUp quote={quote} company={company.name} now={new Date()} />
    </div>
  );
}
