import Link from "next/link";
import { SitePolicyForm } from "@/components/company/site-policy-form";
import { requireRole } from "@/lib/auth/guards";
import { ownerKey } from "@/lib/offline/owner";

export const metadata = { title: "Geolocalización en partes" };
export const instant = false;

export default async function SitePrivacyPage() {
  const { user, company } = await requireRole("ADMIN");
  const owner = ownerKey(company.id, user.id);
  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4 wrap-anywhere">
      <Link href="/mas/empresa" className="tap inline-flex items-center self-start text-sm font-medium text-brand">
        ‹ Datos de la empresa
      </Link>
      <header className="rounded-card bg-brand p-5 text-paper">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>{company.name}</span>
          <span className="rounded-full bg-paper px-3 py-1 text-xs font-bold text-brand">Desactivada</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold leading-tight">Geolocalización en partes</h1>
        <p className="mt-2 text-sm leading-relaxed">Puedes preparar la política de tu empresa.
          Guardarla no activa el GPS ni la publica para la plantilla.</p>
      </header>
      <SitePolicyForm key={owner} owner={owner} />
    </div>
  );
}
