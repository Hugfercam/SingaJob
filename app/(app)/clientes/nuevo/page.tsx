import type { Metadata } from "next";
import Link from "next/link";

import { ClientForm } from "@/components/clients/client-form";
import { requireRole } from "@/lib/auth/guards";
import { listOwnerOptions } from "@/lib/clients/queries";
import { Role } from "@/lib/generated/prisma/client";

export const metadata: Metadata = {
  title: "Nuevo cliente",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

export default async function NewClientPage() {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const owners = await listOwnerOptions(company.id);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl leading-tight font-semibold text-ink">
          Nuevo cliente
        </h1>
        <p className="text-sm text-ink-soft">
          Lo mínimo es el nombre. El resto se puede completar después.
        </p>
      </header>

      <ClientForm mode="create" owners={owners} />

      <Link
        href="/clientes"
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a clientes
      </Link>
    </>
  );
}
