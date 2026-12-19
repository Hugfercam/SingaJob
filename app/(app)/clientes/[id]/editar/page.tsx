import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ClientForm } from "@/components/clients/client-form";
import { requireRole } from "@/lib/auth/guards";
import { getClientForEdit, listOwnerOptions } from "@/lib/clients/queries";
import { Role } from "@/lib/generated/prisma/client";

export const metadata: Metadata = {
  title: "Editar cliente",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

export default async function EditClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const { id } = await params;

  const [client, owners] = await Promise.all([
    getClientForEdit(company.id, id),
    listOwnerOptions(company.id),
  ]);

  if (!client) {
    notFound();
  }

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl leading-tight font-semibold text-ink">
          Editar cliente
        </h1>
        <p className="text-sm text-ink-soft">{client.name}</p>
      </header>

      <ClientForm
        mode="edit"
        clientId={client.id}
        owners={owners}
        defaults={{
          name: client.name,
          phone: client.phone,
          email: client.email,
          address: client.address,
          notes: client.notes,
          status: client.status,
          type: client.type,
          nif: client.nif,
          source: client.source,
          tags: client.tags,
          contactName: client.contactName,
          contactRole: client.contactRole,
          contactPhone: client.contactPhone,
          ownerId: client.ownerId,
          followUpKind: client.followUpKind,
          nextFollowUpAt: client.nextFollowUpAt
            ? client.nextFollowUpAt.toISOString().slice(0, 10)
            : null,
        }}
      />

      <Link
        href={`/clientes/${client.id}`}
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a la ficha
      </Link>
    </>
  );
}
