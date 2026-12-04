import type { Metadata } from "next";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";

import { RegisterForm } from "@/components/auth/register-form";
import { isBetaGateEnabled } from "@/lib/beta/codes";

export const metadata: Metadata = {
  title: "Crear cuenta",
};

// Igual que las páginas protegidas: se renderiza en cada petición para leer la
// variable de la beta al momento.
export const instant = false;

export default async function RegisterPage() {
  // La puerta de la beta se lee en cada petición: si se activa o desactiva la
  // variable, no hace falta volver a desplegar.
  await connection();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-6 py-12">
      <header className="flex flex-col gap-2">
        <Image
          src="/brand/mark.png"
          alt="SignaJob"
          width={48}
          height={48}
          priority
          className="size-12"
        />
        <h1 className="font-display text-2xl leading-tight font-semibold text-ink">
          Crea tu empresa en SignaJob
        </h1>
        <p className="text-sm text-ink-soft">
          Serás el administrador. Podrás invitar a tu equipo después.
        </p>
      </header>

      <RegisterForm betaRequired={isBetaGateEnabled()} />

      <p className="text-sm text-ink-soft">
        ¿Ya tienes cuenta?{" "}
        <Link
          className="font-medium text-brand underline underline-offset-4"
          href="/login"
        >
          Iniciar sesión
        </Link>
      </p>
    </main>
  );
}
