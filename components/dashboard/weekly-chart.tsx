import type { WeekSummary } from "@/lib/dashboard/queries";

export function WeeklyChart({ summary }: { summary: WeekSummary }) {
  const { days, currentTotal, previousTotal, delta } = summary;
  if (!currentTotal && !previousTotal) {
    return (
      <p className="mt-5 text-sm text-ink-soft">
        No hay partes completados en los últimos 14 días. Aquí verás la comparación entre los dos periodos de siete días.
      </p>
    );
  }

  const max = Math.max(...days.map(day => Math.max(day.current, day.previous)));
  return (
    <figure className="mt-2">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
        <span className="text-ink-soft">
          <strong className="text-brand">{currentTotal}</strong> {currentTotal === 1 ? "parte completado" : "partes completados"} en 7 días
        </span>
        <span className={`tabular font-semibold ${delta > 0 ? "text-ok" : "text-ink-soft"}`}>
          {delta > 0 ? "+" : ""}{delta === 0 ? "Sin cambios" : delta} <span className="sr-only">respecto a los siete días anteriores</span>
        </span>
      </figcaption>
      <ol className="mt-6 grid grid-cols-7 gap-1">
        {days.map(({ iso, label, current, previous }) => (
          <li key={iso} className="text-center text-xs">
            <span className="sr-only">{label}: {current} completados, antes {previous}.</span>
            <div aria-hidden="true" className="flex h-24 items-end justify-center gap-0.5 border-b border-line sm:h-28">
              <div className="w-1/3 max-w-5 rounded-t-sm bg-control/50" style={{ height: `${100 * previous / max}%` }} />
              <div className="relative w-1/3 max-w-5 rounded-t-sm bg-accent" style={{ height: `${100 * current / max}%` }}>
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 font-semibold text-brand">{current}</span>
              </div>
            </div>
            <time dateTime={iso} aria-hidden="true" className="mt-2 block text-ink-soft">{label}</time>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent" />Últimos 7 días</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-control/50" />7 días anteriores · {previousTotal}</span>
      </div>
    </figure>
  );
}
