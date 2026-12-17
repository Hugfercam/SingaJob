import type { Metadata } from "next";
import Link from "next/link";

import { TemplateIcon } from "@/components/templates/template-icon";
import { buttonClass, Card, controlClass, SectionTitle } from "@/components/ui/primitives";
import { requireRole } from "@/lib/auth/guards";
import { normalizeSearchTerm } from "@/lib/domain/search";
import { Role } from "@/lib/generated/prisma/client";
import { createTemplateFromExample } from "@/lib/templates/actions";
import { TEMPLATE_EXAMPLES } from "@/lib/templates/examples";
import { listTemplates } from "@/lib/templates/queries";

export const metadata: Metadata = { title: "Plantillas" };
export const instant = false;

function searchable(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const templates = await listTemplates(company.id);
  const { q } = await searchParams;
  const term = normalizeSearchTerm(typeof q === "string" ? q : "");
  const search = searchable(term);
  const matches = templates.filter((template) =>
    [template.name, template.description, ...template.fields.map((field) => field.label)]
      .some((value) => value && searchable(value).includes(search)),
  );

  return (
    <div className="@container flex flex-col gap-6 wrap-anywhere">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl leading-tight font-bold text-brand @xl:text-4xl">Plantillas</h1>
          <p className="mt-1 text-sm text-ink-soft">Biblioteca de partes de {company.name}</p>
        </div>
        <Link className={buttonClass({ size: "md" })} href="/plantillas/nueva">+ Nueva plantilla</Link>
      </header>

      {templates.length ? (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionTitle>Mis plantillas ({matches.length})</SectionTitle>
            <form method="get" className="flex w-full min-w-0 gap-2 @2xl:max-w-sm">
              <input type="search" key={term} defaultValue={term} name="q" maxLength={80}
                placeholder="Nombre, descripción o campo" aria-label="Buscar en mis plantillas"
                className={controlClass + " min-w-0"} />
              <button type="submit" className={buttonClass({ variant: "secondary", className: "shrink-0" })}>Buscar</button>
            </form>
          </div>
          {term && (
            <p className="text-sm text-ink-soft">
              {matches.length ? "Resultados" : "Sin resultados"} para «{term}» ·{" "}
              <Link href="/plantillas" className="text-brand underline">Limpiar búsqueda</Link>
            </p>
          )}
          <ul className="grid grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
            {matches.map((template) => {
              const required = template.fields.filter((field) => field.required).length;
              return (
                <li key={template.id}>
                  <Card className="flex h-full flex-col gap-4 p-panel">
                    <Link href={`/plantillas/${template.id}`} className="group flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <TemplateIcon fields={template.fields} />
                        <span className="rounded-full bg-paper px-3 py-1 text-xs font-medium text-ink-soft">
                          {template.fieldCount} {template.fieldCount === 1 ? "campo" : "campos"}
                        </span>
                      </div>
                      <h3 className="font-display text-xl leading-tight font-semibold text-brand group-hover:underline">{template.name}</h3>
                      {template.description && <p className="line-clamp-3 text-sm text-ink-soft">{template.description}</p>}
                    </Link>
                    <div className="mt-auto rounded-control bg-paper p-3">
                      <p className="mb-2 text-xs font-semibold text-accent-ink">
                        {required ? required + (required === 1 ? " obligatorio" : " obligatorios") : "Campos opcionales"}
                      </p>
                      <ul className="grid gap-1">
                        {template.fields.slice(0, 3).map((field) => (
                          <li key={field.id} className="flex min-w-0 items-center gap-2 text-sm">
                            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-accent" />
                            <span className="truncate">{field.label}</span>
                          </li>
                        ))}
                      </ul>
                      {template.fieldCount > 3 && <p className="mt-1 text-xs text-ink-soft">+ {template.fieldCount - 3} más</p>}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link href={`/plantillas/${template.id}`} className="tap inline-flex items-center text-sm font-medium text-brand hover:underline">Editar</Link>
                      <Link href={`/partes/nuevo?plantilla=${template.id}`} className={buttonClass({ size: "sm", variant: "secondary" })}>+ Crear parte</Link>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <div className="rounded-card bg-brand p-5 text-paper">
          <h2 className="font-display text-2xl font-semibold">Prepara tu primer parte</h2>
          <p className="mt-1 text-sm">Crea una plantilla desde cero o copia uno de los ejemplos para adaptarlo a tu equipo.</p>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 border-t border-line pt-5">
        <SectionTitle>Ejemplos por oficio</SectionTitle>
        <p className="text-sm text-ink-soft">Al usar un ejemplo se crea una copia editable en tu biblioteca.</p>
        <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
          {TEMPLATE_EXAMPLES.map((example) => (
            <li key={example.key}>
              <Card className="flex h-full flex-col gap-3 p-panel">
                <div className="flex items-center gap-3">
                  <TemplateIcon fields={example.fields} />
                  <h3 className="font-semibold text-brand">{example.name}</h3>
                </div>
                <p className="text-sm text-ink-soft">{example.description}</p>
                <details className="text-sm">
                  <summary className="tap cursor-pointer content-center font-medium text-brand">Ver campos ({example.fields.length})</summary>
                  <ul className="list-disc space-y-1 pl-5 text-ink-soft">
                    {example.fields.map((field) => <li key={field.id}>{field.label}</li>)}
                  </ul>
                </details>
                <form action={createTemplateFromExample} className="mt-auto">
                  <input type="hidden" name="example" value={example.key} />
                  <button type="submit" className={buttonClass({ variant: "secondary", size: "sm", className: "w-full" })}>Usar ejemplo</button>
                </form>
              </Card>
            </li>
          ))}
        </ul>
      </section>
      <Link className="self-start text-sm font-medium text-brand underline underline-offset-4" href="/panel">Volver al panel</Link>
    </div>
  );
}
