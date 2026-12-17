import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";

import { AccessPage, accessLink } from "@/components/auth/access-page";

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
    <AccessPage
      label="Registro"
      title="Crea tu empresa"
      description="Administrarás la cuenta y podrás invitar a tu equipo después."
      footer={
        <>¿Ya tienes cuenta? <Link href="/login" className={accessLink}>Iniciar sesión</Link></>
      }
    >
      <RegisterForm betaRequired={isBetaGateEnabled()} />
    </AccessPage>
  );
}
