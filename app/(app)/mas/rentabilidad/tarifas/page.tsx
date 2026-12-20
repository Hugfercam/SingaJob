import { CostForm } from "@/components/costs/cost-form";
import { cash, dayLabel, Header, Money, root } from "@/components/costs/display";
import { Card, controlClass, SectionTitle } from "@/components/ui/primitives";
import { madridDay } from "@/lib/clients/domain";
import { dateKey } from "@/lib/costs/domain";
import { costTeam } from "@/lib/costs/queries";
import { roleLabel } from "@/lib/domain/roles";

export const metadata = { title: "Costes por hora" };
export const instant = false;

export default async function RatesPage() {
  const team = await costTeam();
  const today = madridDay.format(new Date());
  return (
    <div className="@container flex min-w-0 flex-col gap-4 wrap-anywhere">
      <Header title="Costes por hora" href={root} back="Rentabilidad" />
      <Card className="grid gap-4 p-panel">
        <SectionTitle>Nueva tarifa interna</SectionTitle>
        <p className="text-sm text-ink-soft">Indica cuánto le cuesta a la empresa una hora de trabajo. Cada fichaje cerrado usa la tarifa vigente al inicio del turno, según la fecha de Madrid.</p>
        <CostForm op="rate" label="Guardar tarifa">
          <div className="grid gap-3 @3xl:grid-cols-3">
            <label className="grid min-w-0 gap-1">Persona
              <select name="userId" required className={controlClass} defaultValue="">
                <option value="" disabled>Elige una persona</option>
                {team.map(u => <option key={u.id} value={u.id}>{u.name}{!u.active && " · Inactivo"}</option>)}
              </select>
            </label>
            <label className="grid min-w-0 gap-1">Vigente desde
              <input name="validFrom" className={controlClass} type="date" required defaultValue={today} />
            </label>
            <Money label="Coste por hora" />
          </div>
          <p className="text-sm text-ink-soft">Una fecha anterior recalcula los turnos desde ese día hasta la siguiente tarifa.</p>
        </CostForm>
      </Card>
      {team.map(u => {
        const rate = u.laborRates.find(r => dateKey(r.validFrom) <= today);
        return (
          <Card key={u.id} className="p-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="font-semibold text-brand">{u.name}</h2><p className="text-sm text-ink-soft">{roleLabel(u.role)}{!u.active && " · Inactivo"}</p></div>
              <strong className="tabular text-brand">{rate ? cash(rate.cents) + " / h" : "Sin tarifa vigente"}</strong>
            </div>
            {!!u.laborRates.length && <details className="mt-2 border-t border-line">
              <summary className="tap cursor-pointer py-3 text-sm font-semibold text-brand">Historial y tarifas futuras · {u.laborRates.length}</summary>
              {u.laborRates.map(r => (
                <details key={dateKey(r.validFrom)}>
                  <summary className="tap cursor-pointer py-2 text-sm">Desde {dayLabel(dateKey(r.validFrom))} · {cash(r.cents)} / h · Corregir</summary>
                  <CostForm op="rate" label="Aplicar corrección">
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="validFrom" value={dateKey(r.validFrom)} />
                    <input type="hidden" name="previous" value={r.cents} />
                    <Money label="Coste por hora" cents={r.cents} />
                    <p className="text-warn">La corrección cambia el coste de todos los turnos de este periodo.</p>
                  </CostForm>
                </details>
              ))}
            </details>}
          </Card>
        );
      })}
    </div>
  );
}
