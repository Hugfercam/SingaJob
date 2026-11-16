"use client";

import { useActionState } from "react";

import { buttonClass, controlClass, Field } from "@/components/ui/primitives";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password-reset";
import { setNewPassword, type ResetState } from "@/lib/auth/reset-actions";

const initialState: ResetState = null;

export function ResetForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(
    setNewPassword,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />

      <Field
        label="Contraseña nueva"
        htmlFor="password"
        hint={`Al menos ${MIN_PASSWORD_LENGTH} caracteres.`}
        required
      >
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
          className={controlClass}
        />
      </Field>

      <Field label="Repite la contraseña" htmlFor="repeat" required>
        <input
          id="repeat"
          name="repeat"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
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

      <button
        type="submit"
        disabled={pending}
        className={buttonClass({ size: "lg", className: "w-full" })}
      >
        {pending ? "Guardando…" : "Cambiar contraseña"}
      </button>

      <p className="text-xs text-ink-soft">
        Al cambiarla se cerrarán todas las sesiones abiertas de tu cuenta.
      </p>
    </form>
  );
}
