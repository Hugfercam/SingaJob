import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ResetForm } from "@/components/auth/reset-form";
import { isResetUsable } from "@/lib/auth/password-reset";
import { hashSessionToken } from "@/lib/auth/token";
import { getPrisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Nueva contraseña",
};

// Consulta la base para saber si el enlace sigue sirviendo.
export const instant = false;

export default async function ResetPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const record = await getPrisma().passwordReset.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: { expiresAt: true, usedAt: true },
  });

  const usable = record ? isResetUsable(record, new Date()) : false;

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
          {usable ? "Elige una contraseña nueva" : "Este enlace no sirve"}
        </h1>
        <p className="text-sm text-ink-soft">
          {usable
            ? "Al guardarla entrarás con ella y se cerrarán las sesiones abiertas."
            : "Puede que ya se haya usado o que haya caducado. Los enlaces duran una hora."}
        </p>
      </header>

      {usable ? (
        <ResetForm token={token} />
      ) : (
        <Link
          href="/recuperar"
          className="rounded-control bg-brand px-4 py-3 text-center font-medium text-paper transition-colors hover:bg-brand/90"
        >
          Pedir un enlace nuevo
        </Link>
      )}

      <Link
        href="/login"
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a entrar
      </Link>
    </main>
  );
}
