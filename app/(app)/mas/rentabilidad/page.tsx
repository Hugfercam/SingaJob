import Link from "next/link";
import { Alerts, cash, Figures, Header, percent, root } from "@/components/costs/display";
import { buttonClass, Card } from "@/components/ui/primitives";
import { costReport, type CostRow } from "@/lib/costs/queries";
import { margin, hours } from "@/lib/costs/domain";
import { projectStatusLabel } from "@/lib/domain/projects";

export const metadata = { title: "Rentabilidad de obras" };
export const instant = false;

const warning = (r: CostRow) => r.over.length > 0 || (r.sales > 0 && r.spent > r.sales);
const filters = [
  ["todas", "Todas", () => true],
  ["alertas", "Desviaciones", warning],
  ["pendientes", "Datos pendientes", (r: CostRow) => !!r.issues.length || !r.project.costPlan],
  ["activas", "En curso", (r: CostRow) => r.project.status === "ACTIVE"],
  ["terminadas", "Terminadas", (r: CostRow) => r.project.status === "FINISHED"],
] as const;

export default async function ProfitPage({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  const { rows, unlinked } = await costReport();
  const { vista } = await searchParams;
  const [active, , matches] = filters.find(([id]) => vista === id) ?? filters[0];
  const shown = rows.filter(matches).sort((a, b) => Number(warning(b)) - Number(warning(a)));
  const priced = shown.filter(r => r.balance !== null);
  const sales = priced.reduce((n, r) => n + r.sales, 0);
  const spent = priced.reduce((n, r) => n + r.spent, 0);
  return (
    <div className="@container flex min-w-0 flex-col gap-5 wrap-anywhere">
      <Header title="Rentabilidad de obras" href="/mas" back="Más">
        <Link className={buttonClass({})} href={root + "/tarifas"}>Costes por hora</Link>
      </Header>
      <nav aria-label="Filtrar obras" className="flex flex-wrap gap-2">
        {filters.map(([id, label, test]) => (
          <Link key={id} href={id === "todas" ? root : root + "?vista=" + id}
            aria-current={active === id ? "page" : undefined}
            className={buttonClass({ variant: active === id ? "primary" : "secondary", size: "sm" })}>
            {label} · {rows.filter(test).length}
          </Link>
        ))}
      </nav>
      <Figures entries={[
        ["Venta aceptada", cash(priced.length ? sales : null), `${priced.length} de ${shown.length} obras con margen calculable`],
        ["Costes registrados", cash(priced.length ? spent : null), "Sobre las mismas obras"],
        ["Margen provisional", percent(margin(sales, spent)), priced.length ? cash(sales - spent) + " de diferencia" : "Faltan datos"],
      ]} />
      <p className="text-sm text-ink-soft">El margen compara presupuestos aceptados con costes registrados hasta hoy. No incluye costes pendientes ni acredita facturación o cobro.</p>
      {!!unlinked && <Card className="p-panel text-sm">
        <strong className="text-warn">Fichajes cerrados sin obra en la empresa · {unlinked}</strong>
        <p>Quedan fuera de los cálculos. Al fichar, selecciona un parte vinculado a la obra. <Link className="text-brand underline" href="/jornada">Ver Jornada</Link></p>
      </Card>}
      {!shown.length && <Card className="p-panel">{rows.length ? "No hay obras en esta vista." :
        <Link href="/clientes" className="text-brand underline">Crea la primera obra desde la ficha de un cliente.</Link>}</Card>}
      {shown.map(r => (
        <Link key={r.project.id} href={root + "/" + r.project.id}
          className="grid items-center gap-4 rounded-card border border-line bg-surface p-panel shadow-card hover:border-brand @4xl:grid-cols-[1fr_1.2fr]">
          <div className="min-w-0">
            <p className="text-sm text-ink-soft">{r.project.client.name} · {projectStatusLabel(r.project.status)}</p>
            <h2 className="my-2 font-display text-xl font-bold text-brand">{r.project.name} →</h2>
            <Alerts row={r} />
          </div>
          <dl className="grid gap-3 @sm:grid-cols-3">
            {[
              ["Venta", r.project.quotes.length ? cash(r.sales) : "—"],
              ["Costes · " + hours(r.duration), cash(r.spent)],
              ["Margen", percent(r.margin)],
            ].map(([label, amount]) => (
              <div key={label} className="flex flex-wrap justify-between gap-1 @sm:block">
                <dt className="text-xs text-ink-soft">{label}</dt>
                <dd className="tabular font-semibold text-brand">{amount}</dd>
              </div>
            ))}
          </dl>
        </Link>
      ))}
    </div>
  );
}
