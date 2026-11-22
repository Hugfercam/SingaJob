import type { Metadata } from "next";
import Link from "next/link";

import { QuoteForm } from "@/components/quotes/quote-form";
import { requireRole } from "@/lib/auth/guards";
import { listClients, listProjectOptions } from "@/lib/clients/queries";
import { Role } from "@/lib/generated/prisma/client";

export const metadata: Metadata = {
  title: "Nuevo presupuesto",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

export default async function NewQuotePage() {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);

  const [clients, projects] = await Promise.all([
    listClients(company.id),
    listProjectOptions(company.id),
  ]);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl leading-tight font-semibold text-ink">
          Nuevo presupuesto
        </h1>
        <p className="text-sm text-ink-soft">
          Se crea en borrador. Después le añades las líneas.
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
          clients={clients.map((client) => ({ id: client.id, name: client.name }))}
          projects={projects}
        />
      )}

      <Link
        href="/presupuestos"
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a presupuestos
      </Link>
    </>
  );
}
