import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { LoginForm } from "@/components/auth/login-form";
import { isBetaGateEnabled } from "@/lib/beta/codes";

export const metadata: Metadata = {
  title: "Entrar",
};

// La página lee `?recuperada=1`, que es dato de petición: no se puede
// prerenderizar. Al ser un formulario minúsculo, la ruta bloqueante no cuesta.
export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ recuperada?: string }>;
}) {
  const params = await searchParams;
  const recuperada = params.recuperada === "1";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-6 py-12">
      <header className="flex flex-col gap-2">
        <Image
          src="/brand/mark.png"
          alt="SignaJob"
          width={56}
          height={56}
          priority
          className="size-14"
        />
        <h1 className="font-display text-3xl leading-tight font-semibold text-ink">
          Entrar
        </h1>

        <p className="text-sm text-ink-soft">
          Accede con tu email y tu contraseña.
        </p>
      </header>

      {recuperada ? (
        <p
          role="status"
          className="rounded-control bg-brand-soft px-3 py-2 text-sm text-brand"
        >
          Contraseña cambiada. Entra con la nueva.
        </p>
      ) : null}

      <LoginForm betaRequired={isBetaGateEnabled()} />

      <p className="text-sm text-ink-soft">
        ¿Todavía no tienes cuenta?{" "}
        <Link
          className="font-medium text-brand underline underline-offset-4"
          href="/registro"
        >
          Crear una empresa
        </Link>
      </p>

      <p className="text-sm text-ink-soft">
        <Link
          className="font-medium text-brand underline underline-offset-4"
          href="/recuperar"
        >
          He olvidado la contraseña
        </Link>
      </p>
    </main>
  );
}
