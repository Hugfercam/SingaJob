import Image from "next/image";
import { Card, SectionTitle } from "@/components/ui/primitives";
import { appearanceStyle } from "@/lib/company/appearance";
import { defaultBrand, type Brand } from "@/lib/company/brand";

export function AppearanceEditor({ companyName, brand, available, enabled, change }: {
  companyName: string;
  brand: Brand;
  available: boolean;
  enabled: boolean;
  change: (useInApp: boolean) => void;
}) {
  const visual = enabled ? brand : defaultBrand;
  const colors = appearanceStyle(visual);
  return (
    <Card className="mb-4 flex flex-col gap-3 p-panel @xl:p-6">
      <SectionTitle>Apariencia de la aplicación</SectionTitle>
      <p className="text-sm text-ink-soft">
        Al guardar, todo tu equipo verá esta apariencia al volver a abrir la aplicación.
      </p>
      <div role="group" aria-label="Apariencia del equipo" className="flex flex-wrap gap-1 rounded-control bg-paper p-1">
        {["SignaJob", "Mi empresa"].map((label, index) => (
          <button key={label} type="button" aria-pressed={enabled === Boolean(index)}
            disabled={index === 1 && !available} onClick={() => change(Boolean(index))}
            className="tap flex-auto rounded-control px-2 text-sm font-semibold text-brand hover:bg-surface aria-pressed:bg-brand aria-pressed:text-paper disabled:opacity-50">
            {label}
          </button>
        ))}
      </div>
      {!available && <p className="text-sm text-ink-soft">Sube un logotipo o elige colores abajo para habilitar «Mi empresa».</p>}
      <div aria-label="Muestra de la cabecera y el panel" role="img"
        style={enabled ? colors : { ...colors, "--color-brand-soft": "#E4EDF7", "--color-accent-light": "#78EBDA" } as React.CSSProperties}
        className="overflow-hidden rounded-control border border-line bg-paper text-brand">
        <div className="flex items-center gap-2 bg-surface px-3 py-2" style={enabled ? { borderTop: "3px solid var(--app-stripe)" } : undefined}>
          {enabled && !visual.logo ?
            <span className="grid size-8 shrink-0 place-items-center rounded-control bg-brand font-bold text-paper">{companyName.charAt(0).toUpperCase()}</span> :
            <Image unoptimized src={visual.logo ?? "/brand/mark.png"} alt="" width={56} height={32} className="h-8 w-12 shrink-0 object-contain" />}
          <span className="truncate font-display font-bold">{companyName}</span>
        </div>
        <div className="flex min-h-24 text-xs">
          <div className="flex flex-col gap-2 bg-brand p-3 text-paper">
            <span className="rounded bg-paper px-2 py-1 font-bold text-brand">Hoy</span>
            <span className="px-2">Partes</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 p-3">
            <span className="font-display text-lg font-bold">Hoy</span>
            <span className="rounded-control bg-brand px-3 py-2 font-semibold text-paper">+ Nuevo parte</span>
            <span className="h-2 w-full rounded-full bg-brand-soft" />
          </div>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-ink-soft">
        Adaptamos los tonos para facilitar la lectura. Cambiar de apariencia conserva la marca de los documentos y el icono instalado.
      </p>
    </Card>
  );
}
