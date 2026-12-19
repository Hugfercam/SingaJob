import { Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { noteKindLabel } from "@/lib/clients/domain";
import { isValidEmail } from "@/lib/domain/email";
import { telLink, whatsappLink } from "@/lib/domain/phone";
import { canFollowUp, draftMessage, followUpReason, validityDays } from "@/lib/quotes/follow-up";
import type { QuoteDetail } from "@/lib/quotes/queries";
import { ContactForm } from "./contact-form";

const date = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid",
});

export function QuoteFollowUp({ quote, company, now }: { quote: QuoteDetail; company: string; now: Date }) {
  const active = canFollowUp(quote);
  if (!active && !quote.followUps.length) return null;
  const alert = followUpReason(quote, now);
  const expired = quote.status === "EXPIRED" || (quote.validUntil && validityDays(quote.validUntil, now) < 0);
  const reason = alert?.reason ?? (expired ? "expired" : "waiting");
  const email = quote.clientEmail;
  return (
    <div id="seguimiento" className="scroll-mt-32">
      <Card as="section" className="p-panel">
        <SectionTitle action={alert && <StatusBadge tone="active">{alert.label}</StatusBadge>}>
          Seguimiento comercial
        </SectionTitle>
        {active && <ContactForm id={quote.id} previous={quote.followUps[0]?.id ?? ""}
          draft={draftMessage(company, quote.contactName || quote.clientName, quote.number, quote.title, reason)}
          subject={`Presupuesto ${quote.number} · ${quote.title.replace(/[\r\n]/g, " ")}`}
          email={email && isValidEmail(email) && !/[,;]/.test(email) ? email : null}
          whatsapp={whatsappLink(quote.contactPhone) ?? whatsappLink(quote.clientPhone)}
          phone={telLink(quote.contactPhone) ?? telLink(quote.clientPhone)} />}
        {!!quote.followUps.length && <details className="mt-3 border-t border-line">
          <summary className="tap cursor-pointer py-3 text-sm font-semibold text-brand">
            Contactos · {quote.followUps.length} · Último el {date.format(quote.followUps[0].occurredAt)}
          </summary>
          <ol className="divide-y divide-line">
            {quote.followUps.map(note => <li key={note.id} className="py-2 text-sm">
              <strong>{noteKindLabel(note.kind)} · {date.format(note.occurredAt)}</strong>
              <p className="whitespace-pre-line">{note.body}</p>
            </li>)}
          </ol>
        </details>}
      </Card>
    </div>
  );
}
