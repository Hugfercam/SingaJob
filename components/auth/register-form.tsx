"use client";

import { useActionState } from "react";
import { AccessNotice, BetaField } from "@/components/auth/access-feedback";

import { registerCompany, type AuthState } from "@/lib/auth/actions";
import { buttonClass, controlClass } from "@/components/ui/primitives";

const initialState: AuthState = null;

export function RegisterForm({ betaRequired = false }: { betaRequired?: boolean }) {
  const [state, formAction, pending] = useActionState(
    registerCompany,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state?.error ? (
        <AccessNotice>{state.error}</AccessNotice>
      ) : null}

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Nombre de la empresa
        <input
          name="companyName"
          type="text"
          autoComplete="organization"
          required
          defaultValue={state?.values?.companyName ?? ""}
          className={controlClass}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Tu nombre
        <input
          name="name"
          type="text"
          autoComplete="name"
          required
          defaultValue={state?.values?.name ?? ""}
          className={controlClass}
        />
      </label>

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

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Contraseña
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          className={controlClass}
        />
        <span className="text-xs font-normal text-ink-soft">
          Al menos 10 caracteres.
        </span>
      </label>

      {betaRequired ? <BetaField required /> : null}

      <button
        type="submit"
        disabled={pending}
        className={buttonClass({ size: "lg", className: "mt-2 w-full" })}
      >
        {pending ? "Creando cuenta…" : "Crear cuenta"}
      </button>
    </form>
  );
}
