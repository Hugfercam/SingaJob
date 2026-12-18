import type { Metadata } from "next";
import Link from "next/link";

import { QuoteForm } from "@/components/quotes/quote-form";
import { getPrisma } from "@/lib/db";
import { quoteTerms, suggestedValidity } from "@/lib/company/commercial";
import { requireRole } from "@/lib/auth/guards";
import { listClientOptions, listProjectOptions } from "@/lib/clients/queries";
import { Role } from "@/lib/generated/prisma/client";

export const metadata: Metadata = {
  title: "Nuevo presupuesto",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

export default async function NewQuotePage({ searchParams }: {
  searchParams: Promise<{ cliente?: string; obra?: string }>;
}) {
  const { cliente, obra } = await searchParams;
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);

  const [clients, projects, defaults] = await Promise.all([
    listClientOptions(company.id),
    listProjectOptions(company.id),
    getPrisma().commercialDefaults.findUnique({
      where: { companyId: company.id },
      select: { validityDays: true, payment: true, warranty: true },
    }),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl leading-tight font-bold text-brand">
          Nuevo presupuesto
        </h1>
        <p className="text-sm text-ink-soft">
          Guarda el borrador y después añade los materiales y la mano de obra.
        </p>
      </header>

      {clients.length === 0 ? (
        <p className="rounded-control bg-warn/10 px-3 py-2 text-sm text-warn">
          Primero necesitas un cliente.{" "}
          <Link href="/clientes/nuevo" className="font-medium underline underline-offset-2">
            Crear cliente
          </Link>
          .
        </p>
      ) : (
        <QuoteForm
          initialTerms={quoteTerms(defaults)}
          initialValidity={suggestedValidity(defaults?.validityDays)}
          clients={clients}
          initialClientId={cliente}
          initialProjectId={obra}
          projects={projects}
        />
      )}

      <Link
        href="/presupuestos"
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a presupuestos
      </Link>
    </div>
  );
}
