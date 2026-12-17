import type { Metadata } from "next";
import Link from "next/link";

import { requireRole } from "@/lib/auth/guards";
import { TemplateEditor } from "@/components/templates/template-editor";
import { Role } from "@/lib/generated/prisma/client";

export const metadata: Metadata = {
  title: "Nueva plantilla",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

export default async function NewTemplatePage() {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 wrap-anywhere">
      <Link href="/plantillas" className="self-start text-sm font-medium text-brand hover:underline">‹ Plantillas</Link>
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium tracking-wide text-brand uppercase">
          {company.name}
        </p>
        <h1 className="font-display text-3xl leading-tight font-bold text-brand sm:text-4xl">
          Nueva plantilla
        </h1>
        <p className="text-sm text-ink-soft">
          Define los campos que se rellenan en este tipo de trabajo.
        </p>
      </header>

      <TemplateEditor
        initialName=""
        initialDescription=""
        initialFields={[]}
      />
    </div>
  );
}
