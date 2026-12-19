import Link from "next/link";
import { QuoteReminders } from "@/components/quotes/quote-reminders";
import { quoteReminders } from "@/lib/quotes/reminders";
import { buttonClass, Card, SectionTitle, StatusBadge } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { commercialPanel, type CommercialPanel } from "@/lib/clients/commercial";
import { telLink } from "@/lib/domain/phone";
import { Role } from "@/lib/generated/prisma/client";
import { formatCents } from "@/lib/work-orders/money";

export const metadata = { title: "Panel comercial" };
export const instant = false;

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" });
const followDate = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeZone: "Europe/Madrid" });

function Contact({ client, children }: {
  client: CommercialPanel["unscheduled"][number];
  children?: React.ReactNode;
}) {
  const phone = telLink(client.contactPhone) ?? telLink(client.phone);
  const href = `/clientes/${client.id}`;
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-3">
      <div className="min-w-0 flex-1 basis-40">
        {children}
        <Link href={href} className="tap flex items-center font-semibold text-brand hover:underline">{client.name}</Link>
        {client.contactName && <p className="text-sm">{client.contactName}</p>}
        <p className="text-xs text-ink-soft">{client.owner ? "Responsable · " + client.owner.name : "Sin responsable"}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {phone && <a href={phone} aria-label={`Llamar a ${client.name}`} className={buttonClass({ size: "sm" })}>Llamar</a>}
        <Link href={href + "/editar#nextFollowUpAt"} className={buttonClass({ variant: "secondary", size: "sm" })}
          aria-label={`Programar seguimiento de ${client.name}`}>Programar</Link>
      </div>
    </li>
  );
}

function Quotes({ rows }: { rows: CommercialPanel["pending"] }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map(q => (
        <li key={q.id}>
          <Link href={`/presupuestos/${q.id}`} className="group block py-4">
            <div className="flex flex-wrap justify-between gap-2 font-semibold text-brand">
              <span className="group-hover:underline">{q.clientName}</span>
              <span className="tabular">{formatCents(q.totalCents)}</span>
            </div>
            <p className="mt-1 text-sm">{q.number} · {q.title}</p>
            <p className="mt-1 text-xs text-ink-soft">
              {q.sentAt && "Enviado el " + date.format(q.sentAt) + " · "}
              {q.validUntil ? (q.expired ? "Caducó el " : "Vence el ") + date.format(q.validUntil) : "Sin vencimiento"}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function CommercialPage() {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const now = new Date();
  const [{ dated, overdue, unscheduled, pending, expired, totalCents }, reminders] = await Promise.all([
    commercialPanel(company.id, now), quoteReminders(company.id, now),
  ]);
  return (
    <div className="@container flex min-w-0 flex-col gap-5 wrap-anywhere">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/clientes" className="tap inline-flex items-center text-sm font-semibold text-brand hover:underline">‹ Clientes</Link>
          <h1 className="font-display text-3xl font-bold text-brand @xl:text-4xl">Panel comercial</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/clientes/comercial/agenda" className={buttonClass({ variant: "secondary" })}>Agenda comercial</Link>
          <Link href="/clientes/comercial/embudo" className={buttonClass({ variant: "secondary" })}>Embudo de ventas</Link>
          <Link href="/presupuestos/nuevo" className={buttonClass({})}>+ Nuevo presupuesto</Link>
        </div>
      </header>

      <section aria-label="Resumen comercial" className="grid gap-5 rounded-card bg-brand p-panel text-paper shadow-card @xl:grid-cols-2 @xl:p-6">
        <div>
          <p className="text-sm font-semibold text-accent-light">Pendiente de respuesta</p>
          <p className="tabular my-1 font-display text-3xl font-bold @xl:text-4xl">{formatCents(totalCents)}</p>
          <p className="text-sm">{pending.length} {pending.length === 1 ? "presupuesto enviado y vigente" : "presupuestos enviados y vigentes"} · IVA incluido</p>
        </div>
        <div className="grid grid-cols-2 items-center gap-3 border-t border-paper/30 pt-4 @xl:border-t-0 @xl:border-l @xl:pt-0 @xl:pl-6">
          <div><p className="font-display text-3xl font-bold">{dated.length - overdue}</p>Para hoy</div>
          <div><p className="font-display text-3xl font-bold">{overdue}</p>Atrasados</div>
        </div>
      </section>

      <QuoteReminders rows={reminders} />
      <div className="grid items-start gap-5 @4xl:grid-cols-2">
        <Card as="section" className="min-w-0 p-panel">
          <SectionTitle>Seguimientos · {dated.length}</SectionTitle>
          {!dated.length && <p className="py-4 text-sm text-ink-soft">Estás al día. No hay seguimientos pendientes para hoy.</p>}
          <ul className="divide-y divide-line">
            {dated.map(c => (
              <Contact key={c.id} client={c}>
                <StatusBadge tone={c.overdue ? "danger" : "active"}>{c.overdue ? "Atrasado · " + followDate.format(c.date) : "Hoy"}</StatusBadge>
              </Contact>
            ))}
          </ul>
          {!!unscheduled.length && (
            <details className="border-t border-line pt-2">
              <summary className="tap cursor-pointer py-3 font-semibold text-brand">Potenciales sin seguimiento · {unscheduled.length}</summary>
              <ul className="divide-y divide-line">{unscheduled.map(c => <Contact key={c.id} client={c} />)}</ul>
            </details>
          )}
        </Card>
        <Card as="section" className="min-w-0 p-panel">
          <SectionTitle>Presupuestos en espera · {pending.length}</SectionTitle>
          {!pending.length && <p className="py-4 text-sm text-ink-soft">No hay presupuestos vigentes pendientes de respuesta.</p>}
          <Quotes rows={pending} />
          {!!expired.length && (
            <details className="border-t border-line pt-2">
              <summary className="tap cursor-pointer py-3 font-semibold text-brand">Enviados fuera de plazo · {expired.length}</summary>
              <Quotes rows={expired} />
            </details>
          )}
          <Link href="/presupuestos" className="tap inline-flex items-center text-sm font-semibold text-brand underline">Ver todos los presupuestos</Link>
        </Card>
      </div>
    </div>
  );
}
