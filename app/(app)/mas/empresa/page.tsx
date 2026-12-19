import type { Metadata } from "next";
import Link from "next/link";

import { CompanyForm } from "@/components/company/company-form";
import { requireRole } from "@/lib/auth/guards";
import { commercialDraft, commercialSelect } from "@/lib/company/commercial";
import { logoUrl } from "@/lib/company/logo";
import { getPrisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/client";

export const metadata: Metadata = {
  title: "Identidad corporativa",
};

export const instant = false;

export default async function CompanyPage() {
  const auth = await requireRole(Role.ADMIN);

  const company = await getPrisma().company.findUniqueOrThrow({
    where: { id: auth.company.id },
    select: { name: true, cif: true, address: true, phone: true,
      commercial: { select: commercialSelect },
      brand: { select: { primary: true, secondary: true, logo: true, useInApp: true } } },
  });

  return (
    <div className="@container flex min-w-0 flex-col gap-5 wrap-anywhere">
      <Link href="/mas" className="self-start text-sm font-medium text-brand hover:underline">‹ Más</Link>
      <header>
        <h1 className="font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">
          Identidad corporativa
        </h1>
        <p className="mt-1 text-sm text-ink-soft">Configura los datos, la marca y las condiciones de tus documentos.</p>
      </header>
      <CompanyForm
        initialCommercial={commercialDraft(company.commercial)}
        initialUseInApp={company.brand?.useInApp}
        initialBrand={company.brand ? {
          primary: company.brand.primary,
          secondary: company.brand.secondary,
          logo: company.brand.logo ? logoUrl(company.brand.logo) : null,
        } : undefined}
        defaultValues={{
          name: company.name,
          cif: company.cif ?? "",
          address: company.address ?? "",
          phone: company.phone ?? "",
        }}
      />
      <Link href="/mas/empresa/geolocalizacion" prefetch={false}
        className="tap flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface p-4 text-brand shadow-card hover:bg-brand-soft">
        <span className="font-semibold">Geolocalización en partes</span>
        <span className="text-sm">Desactivada · Ver política →</span>
      </Link>
    </div>
  );
}
