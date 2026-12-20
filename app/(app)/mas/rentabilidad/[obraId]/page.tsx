import Link from "next/link";
import { notFound } from "next/navigation";
import { CostForm } from "@/components/costs/cost-form";
import { Alerts, cash, dayLabel, Figures, Header, Money, percent, root } from "@/components/costs/display";
import { buttonClass, Card, controlClass, SectionTitle } from "@/components/ui/primitives";
import { madridDay } from "@/lib/clients/domain";
import { dateKey, expenseItems, hours, items, priceShift, type Amounts } from "@/lib/costs/domain";
import { costReport } from "@/lib/costs/queries";
import { projectStatusLabel } from "@/lib/domain/projects";
import { lineTotalCents } from "@/lib/work-orders/money";

export const metadata = { title: "Costes de obra" };
export const instant = false;

const categories = Object.keys(items) as (keyof Amounts)[];
const changes = (n: number) => (n > 0 ? "+" : "") + cash(n);
const summary = "tap cursor-pointer py-3 text-sm font-semibold text-brand";

export default async function ProjectCosts({ params }: { params: Promise<{ obraId: string }> }) {
  const { obraId } = await params;
  const { rows, byUser } = await costReport(obraId);
  const row = rows[0];
  if (!row) notFound();
  const { project: p, actual, planned, spent, sales, duration } = row;
  const plan = p.costPlan;
  const today = madridDay.format(new Date());
  const shifts = p.workOrders.flatMap(order => order.timeEntries.map(s => ({
    ...s, ...priceShift(s, byUser.get(s.userId) ?? []), order,
  }))).sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());

  return (
    <div className="@container flex min-w-0 flex-col gap-4 wrap-anywhere">
      <Header title={p.name} href={root} back="Rentabilidad">
        <Link href={`/clientes/${p.clientId}/obras/${p.id}`} className={buttonClass({ variant: "secondary", size: "sm" })}>
          Expediente · {p.client.name}
        </Link>
      </Header>
      <Figures entries={[
        ["Venta aceptada", cash(p.quotes.length ? sales : null), "Presupuestos · " + p.quotes.length],
        ["Costes registrados", cash(spent), "Fichajes cerrados · " + hours(duration)],
        ["Margen provisional", percent(row.margin), row.balance === null ? "Revisa los datos pendientes" : cash(row.balance) + " de diferencia"],
      ]} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Alerts row={row} />
        <span className="text-sm text-ink-soft">{projectStatusLabel(p.status)}</span>
      </div>
      <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Card as="section" className="grid min-w-0 gap-3 p-panel">
          <SectionTitle>Previsión y costes</SectionTitle>
          <p className="text-sm text-ink-soft">El margen compara la venta sin IVA con lo registrado hasta hoy. No incluye gastos pendientes ni representa cobros.</p>
          <div className="divide-y divide-line">
            <div className="hidden grid-cols-4 gap-2 pb-2 text-right text-xs text-ink-soft @lg:grid">
              <span className="text-left">Categoría</span><span>Previsto</span><span>Registrado</span><span>Desviación</span>
            </div>
            {[...categories, "total" as const].map(key => {
              const estimate = key === "total" ? planned : plan?.[key] ?? null;
              const amount = key === "total" ? spent : actual[key];
              const delta = estimate === null ? null : amount - estimate;
              return (
                <div key={key} className="grid items-center gap-2 py-3 text-sm last:font-bold @lg:grid-cols-4">
                  <span className="font-semibold text-brand">{key === "total" ? "Total" : items[key]}</span>
                  <span className="tabular flex justify-between gap-1 @lg:block @lg:text-right"><span className="@lg:hidden">Previsto</span>{cash(estimate)}</span>
                  <span className="tabular flex justify-between gap-1 @lg:block @lg:text-right"><span className="@lg:hidden">Registrado</span>{cash(amount)}</span>
                  <span className={`tabular flex justify-between gap-1 @lg:block @lg:text-right ${delta !== null && delta > 0 ? "font-bold text-danger" : ""}`}>
                    <span className="@lg:hidden">Desviación</span>{delta === null ? "—" : changes(delta)}
                  </span>
                </div>
              );
            })}
          </div>
          {planned !== null && <>
            <p className="text-sm font-semibold text-brand">Margen previsto · {percent(row.expected)}</p>
            {planned > 0 && <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-line">
              <div className={spent > planned ? "h-full bg-danger" : "h-full bg-brand"}
                style={{ width: Math.min(100, 100 * spent / planned) + "%" }} />
            </div>}
            <p className={spent > planned ? "text-sm font-semibold text-danger" : "text-sm text-ink-soft"}>
              {planned > 0 && percent(spent / planned) + " consumido · "}
              {spent > planned ? "Superas la previsión en " + cash(spent - planned) : "Quedan " + cash(planned - spent) + " del coste previsto."}
            </p>
          </>}
          <details className="border-t border-line">
            <summary className={summary}>{plan ? "Modificar previsión" : "+ Definir costes previstos"}</summary>
            <CostForm op="plan" label="Guardar previsión" projectId={p.id} key={plan?.version ?? 0}>
              <input type="hidden" name="version" value={plan?.version ?? 0} />
              <p>Costes internos estimados. Escribe 0 si no prevés gastos en una categoría.</p>
              <div className="grid gap-3 @xl:grid-cols-2">
                {categories.map(k => <Money key={k} name={k} label={items[k]} cents={plan?.[k]} />)}
              </div>
            </CostForm>
          </details>
        </Card>
        <Card as="section" className="grid min-w-0 gap-3 p-panel">
          <SectionTitle>Registrar gasto</SectionTitle>
          <CostForm op="expense" projectId={p.id} label="Añadir gasto">
            <label>Tipo
              <select name="kind" className={controlClass}>
                <option value="MATERIAL">Materiales</option>
                <option value="SUBCONTRACT">Subcontratas</option>
                <option value="OTHER">Otros gastos</option>
              </select>
            </label>
            <label>Concepto
              <input name="description" className={controlClass} maxLength={160} required placeholder="Azulejos · albarán 124" />
            </label>
            <label>Fecha
              <input type="date" name="spentOn" required className={controlClass} defaultValue={today} max={today} />
            </label>
            <Money label="Importe sin IVA" />
            <p className="text-xs text-ink-soft">Registra el coste de compra. Las horas del equipo se calculan aparte.</p>
          </CostForm>
        </Card>
      </div>

      <Card as="section" className="p-panel">
        <SectionTitle>Gastos de obra · {p.expenses.filter(e => !e.voidedAt).length}</SectionTitle>
        {!p.expenses.length && <p className="mt-2 text-sm text-ink-soft">Todavía no hay gastos registrados.</p>}
        <ul className="divide-y divide-line">
          {p.expenses.map(e => (
            <li key={e.id} className="py-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-semibold">{e.description}</p>
                  <p className="text-sm text-ink-soft">{items[expenseItems[e.kind]]} · {dayLabel(dateKey(e.spentOn))}</p>
                </div>
                <strong className={e.voidedAt ? "line-through" : "tabular"}>{cash(e.cents)}</strong>
              </div>
              {e.voidedAt ? <p className="text-sm text-warn">Anulado · {dayLabel(madridDay.format(e.voidedAt))}</p> :
                <details>
                  <summary className={summary}>Anular gasto</summary>
                  <CostForm op="void" projectId={p.id} label="Confirmar anulación">
                    <input type="hidden" name="id" value={e.id} />
                    <label className="tap flex items-center gap-2">
                      <input name="confirm" type="checkbox" required value="yes" className="size-5 shrink-0 accent-brand" />
                      Excluir {cash(e.cents)} de los cálculos conservando el registro.
                    </label>
                  </CostForm>
                </details>}
            </li>
          ))}
        </ul>
      </Card>
      <Card as="section" className="p-panel">
        <SectionTitle action={<Link className={buttonClass({ variant: "secondary", size: "sm" })} href={root + "/tarifas"}>Costes por hora</Link>}>
          Mano de obra · {hours(duration)}
        </SectionTitle>
        <p className="my-2 text-sm text-ink-soft">Solo computan turnos cerrados vinculados a un parte de esta obra, con la tarifa del día de entrada.</p>
        <ul className="divide-y divide-line">
          {shifts.map(s => (
            <li key={s.id} className="flex flex-wrap justify-between gap-2 py-3">
              <div>
                <p className="font-semibold">{s.user.name} · {dayLabel(madridDay.format(s.startedAt))}</p>
                <Link className="text-sm text-brand underline" href={"/partes/" + s.order.id}>{s.order.title}</Link>
              </div>
              <div className="text-sm">
                {s.rate !== null ? <p>{hours(s.ms)} × {cash(s.rate)} / h</p> :
                  <p className="text-warn">{s.state === "open" ? "Turno abierto" : s.state === "invalid" ? "Revisar duración" : hours(s.ms) + " · Falta tarifa"}</p>}
                <strong>{cash(s.cents)}</strong>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <Card as="section" className="p-panel">
        <SectionTitle>Presupuestos aceptados · {p.quotes.length}</SectionTitle>
        <p className="my-2 text-sm text-ink-soft">Se suma la base de cada presupuesto aceptado de la obra una vez. Los partes no vuelven a sumarse.</p>
        {p.quotes.map(q => (
          <Link className="tap flex flex-wrap items-center justify-between gap-2 text-brand hover:underline" key={q.id} href={"/presupuestos/" + q.id}>
            <span>{q.number} · {q.title}</span>
            <strong>{cash(q.lines.reduce((n, l) => n + lineTotalCents(l.quantity, l.unitPriceCents), 0))}</strong>
          </Link>
        ))}
      </Card>
    </div>
  );
}
