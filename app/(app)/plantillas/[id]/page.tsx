import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireRole } from "@/lib/auth/guards";
import { TemplateEditor } from "@/components/templates/template-editor";
import { Role } from "@/lib/generated/prisma/client";
import { getTemplate } from "@/lib/templates/queries";

export const metadata: Metadata = {
  title: "Editar plantilla",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

export default async function EditTemplatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const { id } = await params;
  const template = await getTemplate(company.id, id);

  if (!template) {
    notFound();
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 wrap-anywhere">
      <Link href="/plantillas" className="self-start text-sm font-medium text-brand hover:underline">‹ Plantillas</Link>
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium tracking-wide text-brand uppercase">
          {company.name}
        </p>
        <h1 className="font-display text-3xl leading-tight font-bold text-brand sm:text-4xl">
          {template.name}
        </h1>
        <p className="text-sm text-ink-soft">
          Los cambios se aplicarán a los próximos partes. Los anteriores conservarán sus campos.
        </p>
      </header>

      <TemplateEditor
        templateId={template.id}
        initialName={template.name}
        initialDescription={template.description ?? ""}
        initialFields={template.fields}
      />
    </div>
  );
}
