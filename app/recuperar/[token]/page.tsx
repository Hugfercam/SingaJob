import type { Metadata } from "next";
import Link from "next/link";

import { AccessPage, accessLink } from "@/components/auth/access-page";
import { buttonClass } from "@/components/ui/primitives";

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
    <AccessPage
      label="Recuperación de acceso"
      title={usable ? "Elige una contraseña nueva" : "Enlace no válido"}
      description={usable
        ? "Escribe la nueva contraseña dos veces para confirmar el cambio."
        : "Puede que el enlace ya se haya usado o haya caducado. Los enlaces duran una hora."}
      footer={<Link href="/login" className={accessLink}>Volver al inicio de sesión</Link>}
    >
      {usable ? (
        <ResetForm token={token} />
      ) : (
        <Link href="/recuperar" className={buttonClass({ size: "lg" })}>Pedir un enlace nuevo</Link>
      )}
    </AccessPage>
  );
}
