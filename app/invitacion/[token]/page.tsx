import type { Metadata } from "next";
import Link from "next/link";

import { AccessPage, accessLink } from "@/components/auth/access-page";

import { AcceptForm } from "@/components/invitations/accept-form";
import { roleLabel } from "@/lib/domain/roles";
import { INVALID_INVITATION_MESSAGE } from "@/lib/invitations/invitation";
import { findInvitationByToken } from "@/lib/invitations/queries";

export const metadata: Metadata = {
  title: "Invitación",
  // Los enlaces de invitación no deben acabar en un buscador.
  robots: { index: false, follow: false },
};

// Depende del token de la URL y de la base de datos.
export const instant = false;

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invitation = await findInvitationByToken(token);

  if (!invitation || invitation.status !== "pending") {
    return (
      <AccessPage
        label="Invitación al equipo"
        title="Invitación no válida"
        description={INVALID_INVITATION_MESSAGE}
      >
        <Link href="/login" className={accessLink}>Ir a iniciar sesión</Link>
      </AccessPage>
    );
  }

  return (
    <AccessPage
      label="Invitación al equipo"
      title="Únete a tu equipo"
      description={
        <>
          Entrarás en <strong>{invitation.companyName}</strong> como {roleLabel(invitation.role).toLowerCase()} con el correo{" "}
          <strong>{invitation.email}</strong>.
        </>
      }
    >
      <AcceptForm token={token} />
    </AccessPage>
  );
}
