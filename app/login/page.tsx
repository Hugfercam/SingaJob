import type { Metadata } from "next";
import Link from "next/link";

import { AccessPage, accessLink } from "@/components/auth/access-page";
import { AccessNotice } from "@/components/auth/access-feedback";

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
    <AccessPage
      label="Acceso al panel"
      title="Hola de nuevo"
      description="Entra para consultar tus partes de trabajo."
      footer={
        <>¿Todavía no tienes cuenta? <Link href="/registro" className={accessLink}>Crear una empresa</Link></>
      }
    >
      {recuperada && (
        <AccessNotice success>Contraseña actualizada. Ya puedes entrar con la nueva.</AccessNotice>
      )}
      <LoginForm betaRequired={isBetaGateEnabled()} />
    </AccessPage>
  );
}
