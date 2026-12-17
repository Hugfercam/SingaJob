"use client";

import { useActionState } from "react";
import { AccessNotice } from "@/components/auth/access-feedback";

import { buttonClass, controlClass, Field } from "@/components/ui/primitives";
import { requestPasswordReset, type ResetState } from "@/lib/auth/reset-actions";

const initialState: ResetState = null;

export function ForgotForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field
        label="Correo electrónico"
        htmlFor="email"
        required
      >
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={controlClass}
        />
      </Field>

      {state && "error" in state ? (
        <AccessNotice>{state.error}</AccessNotice>
      ) : null}

      {state && "ok" in state ? (
        <AccessNotice success>{state.ok}</AccessNotice>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className={buttonClass({ size: "lg", className: "w-full" })}
      >
        {pending ? "Enviando…" : "Enviar enlace"}
      </button>
    </form>
  );
}
