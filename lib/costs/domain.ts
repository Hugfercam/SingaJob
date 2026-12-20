import type { ExpenseKind } from "@/lib/generated/prisma/client";
import { lineTotalCents } from "@/lib/work-orders/money";
import { madridDay } from "@/lib/clients/domain";

export const items = {
  labor: "Mano de obra", materials: "Materiales", subcontract: "Subcontratas", other: "Otros gastos",
};
export const expenseItems = {
  MATERIAL: "materials", SUBCONTRACT: "subcontract", OTHER: "other",
} as const satisfies Record<ExpenseKind, keyof typeof items>;
export type Amounts = Record<keyof typeof items, number>;
export type Rate = { validFrom: Date; cents: number };
type Shift = { startedAt: Date; endedAt: Date | null; userId: string };
type Costs = {
  costPlan: Amounts | null;
  expenses: { kind: ExpenseKind; cents: number; voidedAt: Date | null }[];
  quotes: { lines: { quantity: number; unitPriceCents: number }[] }[];
  workOrders: { timeEntries: Shift[] }[];
};

export const dateKey = (date: Date) => date.toISOString().slice(0, 10);
export const total = (a: Amounts) => a.labor + a.materials + a.subcontract + a.other;
export const hours = (ms: number) => (ms / 3600000).toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " h";
export function margin(sales: number, costs: number) {
  return sales > 0 ? (sales - costs) / sales : null;
}

export function priceShift(s: Shift, rates: Rate[]) {
  if (!s.endedAt) return { state: "open", ms: 0, cents: null, rate: null } as const;
  const ms = s.endedAt.getTime() - s.startedAt.getTime();
  if (ms <= 0) return { state: "invalid", ms: 0, cents: null, rate: null } as const;
  // Cada fichaje usa la tarifa vigente al empezar, incluso si cruza medianoche.
  const day = madridDay.format(s.startedAt);
  let rate: Rate | undefined;
  for (const r of rates) {
    if (dateKey(r.validFrom) <= day && (!rate || r.validFrom > rate.validFrom)) rate = r;
  }
  if (!rate) return { state: "missing", ms, cents: null, rate: null } as const;
  return { state: "priced", ms, cents: Math.round(ms * rate.cents / 3600000), rate: rate.cents } as const;
}

// La consulta entrega solo presupuestos aceptados. Sus líneas se copian al
// convertirlos en partes, por lo que las líneas del parte no se suman otra vez.
export function projectBalance(project: Costs, rates: Map<string, Rate[]>) {
  const sales = project.quotes.reduce((sum, quote) => sum + quote.lines.reduce(
    (amount, line) => amount + lineTotalCents(line.quantity, line.unitPriceCents), 0), 0);
  const actual: Amounts = { labor: 0, materials: 0, subcontract: 0, other: 0 };
  const issues: string[] = [];
  let duration = 0, missing = 0, open = 0, invalid = 0;
  for (const order of project.workOrders) {
    for (const shift of order.timeEntries) {
      const row = priceShift(shift, rates.get(shift.userId) ?? []);
      duration += row.ms;
      if (row.state === "open") open++;
      if (row.state === "missing") missing++;
      if (row.state === "invalid") invalid++;
      actual.labor += row.cents ?? 0;
    }
  }
  for (const expense of project.expenses) {
    if (!expense.voidedAt) actual[expenseItems[expense.kind]] += expense.cents;
  }
  const plan = project.costPlan;
  const planned = plan ? total(plan) : null;
  const spent = total(actual);
  if (!project.quotes.length) issues.push("Sin presupuesto aceptado");
  else if (!sales) issues.push("Venta sin importe");
  if (missing) issues.push(`Fichajes sin tarifa · ${missing}`);
  if (open) issues.push(`Fichajes abiertos · ${open}`);
  if (invalid) issues.push(`Fichajes con duración inválida · ${invalid}`);
  if (!duration && plan?.labor !== 0) issues.push("Sin horas vinculadas");
  if (!spent) issues.push("Sin costes registrados");
  const over = plan ? (Object.keys(items) as (keyof Amounts)[]).filter(key => actual[key] > plan[key]) : [];
  return {
    sales, actual, spent, planned, duration, issues, over,
    difference: planned === null ? null : spent - planned,
    expected: planned === null ? null : margin(sales, planned),
    balance: issues.length ? null : sales - spent,
    margin: issues.length ? null : margin(sales, spent),
  };
}
