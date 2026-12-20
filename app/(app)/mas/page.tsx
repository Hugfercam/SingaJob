import type { Metadata } from "next";
import Link from "next/link";

import { NoticePreferences } from "@/components/pwa/notice-preferences";
import { activePolicy } from "@/lib/work-orders/site-service";
import { PushSettings } from "@/components/pwa/push-settings";
import { ownerKey } from "@/lib/offline/owner";
import { InstallButton } from "@/components/pwa/install-button";
import { logout } from "@/lib/auth/actions";
import { requireSession } from "@/lib/auth/guards";
import { Button, Card, SectionTitle } from "@/components/ui/primitives";
import { roleLabel } from "@/lib/domain/roles";
import { Role } from "@/lib/generated/prisma/client";

export const metadata: Metadata = {
  title: "Más",
};

export const instant = false;

export default async function MorePage() {
  const { user, company } = await requireSession();
  const siteOptions = company?.id ? await activePolicy(company.id).catch(() => null) : null;
  const isOffice = user.role === Role.ADMIN || user.role === Role.MANAGER;

  const links = isOffice
    ? [
        { href: "/presupuestos", label: "Presupuestos" },
        { href: "/mas/rentabilidad", label: "Rentabilidad de obras" },
        ...(user.role === Role.ADMIN ? [{ href: "/mas/empresa", label: "Identidad corporativa" }] : []),
        { href: "/plantillas", label: "Plantillas de parte" },
        { href: "/equipo", label: "Equipo" },
        { href: "/clientes", label: "Clientes y obras" },
      ]
    : [{ href: "/partes", label: "Mis partes" }];

  return (
    <>
      <SectionTitle>Tu cuenta</SectionTitle>

      <Card className="flex flex-col gap-1 px-4 py-3">
        <p className="font-medium text-ink">{user.name}</p>
        <p className="text-sm text-ink-soft">{user.email}</p>
        <p className="text-sm text-ink-soft">{roleLabel(user.role)}</p>
      </Card>

      <SectionTitle>Ajustes</SectionTitle>

      <Card className="flex flex-col divide-y divide-line">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="tap flex items-center justify-between px-4 py-3 text-ink transition-colors hover:bg-brand-soft/40"
          >
            <span className="font-medium">{link.label}</span>
            <span aria-hidden="true" className="text-ink-soft">
              →
            </span>
          </Link>
        ))}
      </Card>

      <SectionTitle>Privacidad</SectionTitle>
      <Card className="px-4">
        <details>
          <summary className="tap cursor-pointer py-3 font-semibold text-brand">
            Ubicación al trabajar con partes
          </summary>
          <div className="flex flex-col gap-3 pb-4 text-sm leading-relaxed text-ink-soft">
            <p><strong className="text-ink">{siteOptions ? "Verificación puntual disponible." : "Verificación desactivada."}</strong>{" "}
              Puedes iniciar y cerrar un parte sin GPS, también sin cobertura.
              {siteOptions && " En la verificación, «Comprobar una vez» envía el resultado y la hora a oficina."}
            </p>
            <p>Para situar el acceso de una obra o parte puedes marcarlo en el mapa o usar el GPS una vez.
              Al enviar una propuesta, oficina recibe el punto elegido y el radio para revisarlos.
              Es opcional y no activa seguimiento continuo.</p>
            <p>Los nuevos albaranes y sus correos no incluyen las coordenadas de inicio y fin.
              Los documentos anteriores pueden conservarlas. El fichaje de Jornada funciona por separado.</p>
            <p>Si la empresa propone una comprobación, debe informarte antes. Podrás pedir una alternativa
              sin móvil personal y una revisión humana si hay errores.</p>
            <p>Para consultar tus datos, pedir una rectificación, limitar su uso o solicitar su supresión,
              contacta con la administración de {company?.name ?? "tu empresa"}.
              Indica el parte y la fecha, sin enviar tu ubicación.</p>
          </div>
        </details>
      </Card>

      <SectionTitle>Aplicación</SectionTitle>

      <InstallButton />
      <NoticePreferences owner={ownerKey(user.companyId, user.id)} technician={!isOffice} />
      <PushSettings owner={ownerKey(user.companyId, user.id)} />

      <p className="text-xs text-ink-soft">
        El botón <strong className="font-semibold">Modo obra</strong> de arriba
        agranda la letra y los controles para trabajar con guantes o al sol. Se
        guarda en este dispositivo.
      </p>

      <form action={logout}>
        <Button type="submit" variant="secondary" className="w-full">
          Cerrar sesión
        </Button>
      </form>
    </>
  );
}
