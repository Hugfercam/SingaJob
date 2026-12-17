"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AccessNotice, BetaField } from "@/components/auth/access-feedback";

import { login, type AuthState } from "@/lib/auth/actions";
import { buttonClass, controlClass } from "@/components/ui/primitives";

const initialState: AuthState = null;

export function LoginForm({ betaRequired = false }: { betaRequired?: boolean }) {
  const [state, formAction, pending] = useActionState(login, initialState);

  // El código solo aparece cuando el servidor dice que hace falta: las empresas
  // que ya están dentro entran con email y contraseña, sin ver este campo.
  const showCode = betaRequired && state?.codeRequired === true;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state?.error ? (
        <AccessNotice>{state.error}</AccessNotice>
      ) : null}

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Correo electrónico
        <input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={state?.values?.email ?? ""}
          className={controlClass}
        />
      </label>

      <div className="flex flex-col gap-1 text-sm font-medium text-ink">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <label htmlFor="password">Contraseña</label>
          <Link href="/recuperar" className="py-1 text-brand underline underline-offset-4 hover:text-accent-ink">¿La has olvidado?</Link>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={controlClass}
        />
      </div>

      {showCode ? <BetaField /> : null}

      <button
        type="submit"
        disabled={pending}
        className={buttonClass({ size: "lg", className: "mt-2 w-full" })}
      >
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
