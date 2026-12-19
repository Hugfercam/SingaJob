import Link from "next/link";
import { QuoteReminders } from "@/components/quotes/quote-reminders";
import { quoteReminders } from "@/lib/quotes/reminders";
import { AgendaForm } from "@/components/clients/agenda-form";
import { buttonClass, Card, controlClass, StatusBadge } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { getAgenda, shiftDay, type AgendaParams } from "@/lib/clients/agenda";
import { followUpType, madridDay } from "@/lib/clients/domain";
import { telLink } from "@/lib/domain/phone";
import { Role } from "@/lib/generated/prisma/client";

export const metadata = { title: "Agenda comercial" };
export const instant = false;

const route = "/clientes/comercial/agenda";
const date = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });
const small = buttonClass({ size: "sm", variant: "secondary" });

export default async function AgendaPage({ searchParams }: {
  searchParams: Promise<AgendaParams & { cliente?: string; guardado?: string }>;
}) {
  const { company, user } = await requireRole(Role.ADMIN, Role.MANAGER);
  const params = await searchParams;
  const now = new Date();
  const agenda = await getAgenda(company.id, user.id, params, now);
  const { today, day, week, daily, owners, clients, filter, byDay, outside } = agenda;
  const selected = clients.find(c => c.id === params.cliente)?.id ?? "";
  const reminders = agenda.days.includes(today) ? await quoteReminders(company.id, now,
    filter === "yo" ? user.id : filter === "sin" ? null : filter || undefined) : [];
  const move = daily ? 1 : 7;
  function url(fecha: string, single = daily, clientId?: string) {
    const query = new URLSearchParams({ fecha, vista: single ? "dia" : "semana" });
    if (filter) query.set("responsable", filter);
    if (clientId) query.set("cliente", clientId);
    return route + "?" + query + (clientId ? "#programar" : "");
  }

  function appointments(rows: typeof outside) {
    return (
      <ul className="divide-y divide-line">
        {rows.map(c => {
          const phone = telLink(c.contactPhone) ?? telLink(c.phone);
          return (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1 basis-52">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={c.date < today ? "danger" : "active"}>{followUpType(c.followUpKind)}</StatusBadge>
                  {c.date < today && <span className="text-xs font-semibold text-danger">Atrasado · {c.date.split("-").reverse().join("/")}</span>}
                </div>
                <Link href={`/clientes/${c.id}`} className="mt-1 block font-semibold text-brand hover:underline">{c.name}</Link>
                <p className="mt-1 text-sm text-ink-soft">{c.contactName && c.contactName + " · "}{c.owner}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {phone && <a className={buttonClass({ size: "sm" })} href={phone} aria-label={`Llamar a ${c.name}`}>Llamar</a>}
                <Link className={small} href={url(day, daily, c.id)} aria-label={`Reprogramar seguimiento de ${c.name}`}>Reprogramar</Link>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="@container flex min-w-0 flex-col gap-4 wrap-anywhere">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link className="tap inline-flex items-center text-sm font-semibold text-brand" href="/clientes/comercial">‹ Panel comercial</Link>
          <h1 className="font-display text-3xl font-bold text-brand @xl:text-4xl">Agenda comercial</h1>
        </div>
        <div className="flex gap-1 rounded-control bg-surface p-1">
          {[true, false].map(single => (
            <Link key={String(single)} href={url(day, single)} aria-current={daily === single ? "page" : undefined}
              className={buttonClass({ variant: daily === single ? "primary" : "ghost", size: "sm" })}>{single ? "Día" : "Semana"}</Link>
          ))}
        </div>
      </header>

      <section aria-label="Calendario" className="rounded-card bg-brand p-panel text-paper shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold @xl:text-2xl">
              {daily ? date.format(new Date(day)) : short.format(new Date(week[0])) + " – " + short.format(new Date(week[6]))} · {day.slice(0, 4)}
            </h2>
            <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-accent-light"><span>Para hoy · {agenda.dueToday}</span><span>Atrasados · {agenda.overdue.length}</span></p>
          </div>
          <div className="flex gap-1">
            <Link className={small} aria-label={daily ? "Día anterior" : "Semana anterior"} href={url(shiftDay(day, -move))}>←</Link>
            <Link className={small} href={url(today)}>Hoy</Link>
            <Link className={small} aria-label={daily ? "Día siguiente" : "Semana siguiente"} href={url(shiftDay(day, move))}>→</Link>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1 @xl:gap-2">
          {byDay.map(({ day: key, rows }, index) => (
            <Link key={key} href={url(key, true)} aria-current={key === day ? "date" : undefined}
              aria-label={date.format(new Date(key)) + ", seguimientos " + rows.length}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-control py-2 text-sm focus-visible:outline-paper ${key === day ? "bg-paper text-brand" : "bg-paper/10 hover:bg-paper/20"}`}>
              <span>{["L", "M", "X", "J", "V", "S", "D"][index]}</span>
              <strong className="text-lg">{Number(key.slice(-2))}</strong>
              <span className="tabular text-xs">{rows.length || "–"}</span>
            </Link>
          ))}
        </div>
      </section>

      <form className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="vista" value={daily ? "dia" : "semana"} />
        <label className="min-w-0 flex-1 basis-40 text-sm">Ir a fecha
          <input key={day} className={controlClass} type="date" name="fecha" defaultValue={day} required />
        </label>
        <label className="min-w-0 flex-1 basis-48 text-sm">Responsable
          <select key={filter} className={controlClass} name="responsable" defaultValue={filter}>
            <option value="">Todo el equipo</option>
            <option value="yo">Mis seguimientos</option>
            <option value="sin">Sin responsable</option>
            {owners.filter(o => o.id !== user.id).map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
        <button className={small}>Aplicar</button>
      </form>
      {params.guardado === "1" && <p role="status" className="text-sm font-semibold text-ok">Seguimiento guardado. Mostrando todo el equipo.</p>}
      {clients.length ? <AgendaForm key={selected + day + filter + daily} initial={selected} day={day} daily={daily} owners={owners}
        clients={clients.map(c => ({ id: c.id, name: c.name, ownerId: c.ownerId ?? "", kind: c.followUpKind ?? "",
          date: c.nextFollowUpAt ? madridDay.format(c.nextFollowUpAt) : "", updatedAt: c.updatedAt.toISOString() }))
          .sort((a, b) => a.name.localeCompare(b.name, "es"))} />
        : <Link className={small} href="/clientes/nuevo">+ Nuevo cliente</Link>}

      <QuoteReminders rows={reminders} />
      {!!outside.length && <details className="rounded-card border border-danger/30 bg-surface px-4">
        <summary className="tap cursor-pointer py-3 font-semibold text-danger">Atrasados fuera de esta vista · {outside.length}</summary>
        {appointments(outside)}
      </details>}
      {byDay.filter(d => agenda.days.includes(d.day) && (daily || d.rows.length)).map(d => (
        <Card key={d.day} as="section" className="p-panel">
          <h2 className="border-b border-line pb-3 font-display text-xl font-semibold text-brand first-letter:uppercase">
            {d.day === today && "Hoy · "}{date.format(new Date(d.day))} · {d.rows.length}
          </h2>
          {appointments(d.rows)}
          {!d.rows.length && <p className="pt-3 text-sm text-ink-soft">Sin seguimientos para este día.</p>}
        </Card>
      ))}
      {!daily && !byDay.some(d => d.rows.length) && <Card className="p-panel">Sin seguimientos para esta semana.</Card>}
      <p className="text-sm text-ink-soft">Fechas de Madrid. Activa el resumen diario en <Link className="font-semibold text-brand underline" href="/mas">Más → Mis notificaciones</Link>.</p>
    </div>
  );
}
