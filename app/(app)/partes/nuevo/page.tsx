import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/guards";
import { listClientOptions, listProjectOptions } from "@/lib/clients/queries";
import { Role } from "@/lib/generated/prisma/client";
import { listTemplates } from "@/lib/templates/queries";
import { WorkOrderForm } from "@/components/work-orders/work-order-form";
import { listAssignableUsers } from "@/lib/work-orders/queries";

export const metadata: Metadata = {
  title: "Nuevo parte",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

export default async function NewWorkOrderPage({ searchParams }: {
  searchParams: Promise<{ cliente?: string; obra?: string; responsable?: string; plantilla?: string }>;
}) {
  const { cliente, obra, responsable, plantilla } = await searchParams;
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);

  const [clients, projects, templates, users] = await Promise.all([
    listClientOptions(company.id),
    listProjectOptions(company.id),
    listTemplates(company.id),
    listAssignableUsers(company.id),
  ]);

  // Sin clientes no hay parte posible: se manda a crearlos.
  if (clients.length === 0) {
    redirect("/clientes/nuevo");
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium tracking-wide text-brand uppercase">
          {company.name}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">Nuevo parte</h1>
        <p className="text-sm text-ink-soft">
          Elige cliente, plantilla y a quién se lo asignas.
        </p>
      </header>

      <WorkOrderForm
        clients={clients}
        initialClientId={cliente}
        initialProjectId={obra}
        initialAssigneeId={responsable}
        initialTemplateId={plantilla}
        projects={projects}
        templates={templates.map((template) => ({
          id: template.id,
          name: template.name,
        }))}
        users={users.map((user) => ({
          id: user.id,
          name: user.name,
          role: user.role,
        }))}
      />

      <Link
        className="text-sm font-medium text-brand underline underline-offset-4"
        href="/partes"
      >
        Volver a partes
      </Link>
    </div>
  );
}
