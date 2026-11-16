"use client";

import { useActionState } from "react";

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
        label="Email"
        htmlFor="email"
        hint="El de la cuenta con la que entras en SignaJob."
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
        <p
          role="alert"
          className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      {state && "ok" in state ? (
        <p
          role="status"
          className="rounded-control bg-brand-soft px-3 py-2 text-sm text-brand"
        >
          {state.ok}
        </p>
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
