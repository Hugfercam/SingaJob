import type { ReactNode } from "react";
import { AlertIcon, CheckCircleIcon } from "@/components/ui/icons";
import { controlClass } from "@/components/ui/primitives";

export function AccessNotice({ children, success = false }: { children: ReactNode; success?: boolean }) {
  const Icon = success ? CheckCircleIcon : AlertIcon;
  const tone = success ? "bg-accent-soft text-ok" : "bg-danger/10 text-danger";

  return (
    <p role={success ? "status" : "alert"} className={`flex items-start gap-2 rounded-control px-4 py-3 text-sm font-medium ${tone}`}>
      <Icon className="size-5 shrink-0" />
      {children}
    </p>
  );
}

export function BetaField({ required = false }: { required?: boolean }) {
  return (
    <div className="rounded-card border border-ok/25 bg-accent-soft/50 p-4">
      <label htmlFor="betaCode" className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-brand">
        Código de acceso
        <span className="text-xs font-bold tracking-wider text-ok uppercase">Beta privada</span>
      </label>
      <input
        id="betaCode"
        name="betaCode"
        type="text"
        inputMode="text"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        required={required}
        aria-describedby="beta-hint"
        placeholder="SIGNA-XXXX-XXXX"
        className={`${controlClass} mt-2 font-mono tracking-wider uppercase`}
      />
      <p id="beta-hint" className="mt-2 text-xs text-ink-soft">
        Usa el código que recibió tu empresa para participar en la beta.
      </p>
    </div>
  );
}
