import type { Metadata } from "next";
import Link from "next/link";

import { CompanyForm } from "@/components/company/company-form";
import { requireRole } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/db";
import { Role } from "@/lib/generated/prisma/client";

export const metadata: Metadata = {
  title: "Datos de la empresa",
};

export const instant = false;

export default async function CompanyPage() {
  const auth = await requireRole(Role.ADMIN);

  const company = await getPrisma().company.findUniqueOrThrow({
    where: { id: auth.company.id },
    select: { name: true, cif: true, address: true, phone: true },
  });

  return (
    <div className="@container flex min-w-0 flex-col gap-5 wrap-anywhere">
      <Link href="/mas" className="self-start text-sm font-medium text-brand hover:underline">‹ Más</Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">
          Identidad de empresa
        </h1>
        <a href="#documentos" className="tap inline-flex items-center text-sm font-medium text-brand underline underline-offset-4 @3xl:hidden">
          Ver documentos ↓
        </a>
      </header>
      <Link href="/mas/empresa/geolocalizacion" prefetch={false}
        className="tap flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface p-4 text-brand shadow-card hover:bg-brand-soft">
        <span className="font-semibold">Geolocalización en partes</span>
        <span className="text-sm">Desactivada · Ver política →</span>
      </Link>
      <CompanyForm
        defaultValues={{
          name: company.name,
          cif: company.cif ?? "",
          address: company.address ?? "",
          phone: company.phone ?? "",
        }}
      />
    </div>
  );
}
