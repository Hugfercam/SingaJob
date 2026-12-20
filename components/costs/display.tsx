import Link from "next/link";
import { StatusBadge, controlClass } from "@/components/ui/primitives";
import { formatCents } from "@/lib/work-orders/money";
import type { CostRow } from "@/lib/costs/queries";

export const root = "/mas/rentabilidad";
export const cash = (value: number | null) => value === null ? "—" : formatCents(value);
export const percent = (value: number | null) => value === null ? "—" :
  value.toLocaleString("es-ES", { style: "percent", maximumFractionDigits: 1 });
export const dayLabel = (iso: string) => iso.split("-").reverse().join("/");

export function Money({ label, name = "amount", cents }: { label: string; name?: string; cents?: number }) {
  return (
    <label className="grid min-w-0 gap-1">{label} (€)
      <input className={controlClass} name={name} required inputMode="decimal" maxLength={16}
        placeholder="0,00" defaultValue={cents === undefined ? "" : (cents / 100).toFixed(2).replace(".", ",")} />
    </label>
  );
}

export function Header({ title, back, href, children }: {
  title: string; back: string; href: string; children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <Link className="tap inline-flex items-center text-sm font-semibold text-brand hover:underline" href={href}>‹ {back}</Link>
        <h1 className="font-display text-3xl font-bold text-brand @xl:text-4xl">{title}</h1>
        <p className="mt-1 text-sm text-ink-soft">Uso interno de oficina · Importes sin IVA</p>
      </div>
      {children}
    </header>
  );
}

export function Figures({ entries }: { entries: [string, string, string][] }) {
  return (
    <dl className="grid gap-4 rounded-card bg-brand p-panel text-paper shadow-card @2xl:grid-cols-3 @2xl:p-6">
      {entries.map(([label, amount, hint]) => (
        <div key={label} className="min-w-0 border-paper/30 not-first:border-t not-first:pt-3 @2xl:not-first:border-t-0 @2xl:not-first:border-l @2xl:not-first:pt-0 @2xl:not-first:pl-4">
          <dt className="text-sm font-semibold text-accent-light">{label}</dt>
          <dd className="tabular my-1 font-display text-2xl font-bold @5xl:text-3xl">{amount}</dd>
          <dd className="text-sm">{hint}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Alerts({ row }: { row: CostRow }) {
  return (
    <div className="flex flex-wrap gap-2">
      {row.sales > 0 && row.spent > row.sales && <StatusBadge tone="danger">Costes superiores a la venta</StatusBadge>}
      {row.difference !== null && row.difference > 0 && <StatusBadge tone="danger">Exceso de {cash(row.difference)}</StatusBadge>}
      {row.over.length > 0 && (row.difference ?? 0) <= 0 && <StatusBadge tone="danger">Desviación por categoría</StatusBadge>}
      {row.planned === null && <StatusBadge>Sin previsión</StatusBadge>}
      {row.issues.map(issue => <StatusBadge key={issue}>{issue}</StatusBadge>)}
      {!row.issues.length && row.planned !== null && !row.over.length && row.spent <= row.sales &&
        <StatusBadge tone="done">Dentro de previsión</StatusBadge>}
    </div>
  );
}
