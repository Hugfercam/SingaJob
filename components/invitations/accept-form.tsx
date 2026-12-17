"use client";

import { useActionState } from "react";
import { AccessNotice } from "@/components/auth/access-feedback";

import { buttonClass, controlClass } from "@/components/ui/primitives";
import { acceptInvitation, type AcceptState } from "@/lib/invitations/actions";

const initialState: AcceptState = null;

export function AcceptForm({ token }: { token: string }) {
  // El token viaja fijado al servidor: no se puede manipular desde la página.
  const boundAction = acceptInvitation.bind(null, token);
  const [state, formAction, pending] = useActionState(
    boundAction,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state?.error ? (
        <AccessNotice>{state.error}</AccessNotice>
      ) : null}

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Tu nombre
        <input
          name="name"
          type="text"
          autoComplete="name"
          required
          defaultValue={state?.name ?? ""}
          className={controlClass}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Elige una contraseña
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

      <button
        type="submit"
        disabled={pending}
        className={buttonClass({ size: "lg", className: "mt-2 w-full" })}
      >
        {pending ? "Entrando…" : "Aceptar invitación y entrar"}
      </button>
    </form>
  );
}
