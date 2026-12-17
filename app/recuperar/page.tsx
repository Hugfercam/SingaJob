import type { Metadata } from "next";
import Link from "next/link";

import { AccessPage, accessLink } from "@/components/auth/access-page";

import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
};

export default function ForgotPage() {

  return (
    <AccessPage
      label="Recuperación de acceso"
      title="¿Olvidaste tu contraseña?"
      description="Escribe el correo de tu cuenta para pedir un enlace. Tendrás una hora para usarlo."
      footer={<Link href="/login" className={accessLink}>Volver al inicio de sesión</Link>}
    >
      <ForgotForm />
    </AccessPage>
  );
}
