import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
};

export default function ForgotPage() {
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
          Recuperar contraseña
        </h1>
        <p className="text-sm text-ink-soft">
          Te enviamos un enlace para elegir una nueva. Caduca en una hora.
        </p>
      </header>

      <ForgotForm />

      <Link
        href="/login"
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a entrar
      </Link>
    </main>
  );
}
