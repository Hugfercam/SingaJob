import { useState } from "react";

import { Card, SectionTitle } from "@/components/ui/primitives";

export type CompanyIdentity = {
  name: string;
  cif: string;
  address: string;
  phone: string;
};

const documents = ["Presupuesto", "Albarán"] as const;

export function DocumentPreview({ company }: { company: CompanyIdentity }) {
  const [document, setDocument] = useState<(typeof documents)[number]>("Presupuesto");
  const quote = document === "Presupuesto";

  return (
    <section id="documentos" className="min-w-0 scroll-mt-32 @3xl:sticky @3xl:top-32">
      <Card className="flex flex-col gap-4 p-panel">
        <SectionTitle>Vista previa</SectionTitle>
        <div role="group" aria-label="Tipo de documento" className="grid grid-cols-2 gap-1 rounded-control bg-paper p-1">
          {documents.map((label) => (
            <button type="button" key={label} aria-pressed={document === label}
              onClick={() => setDocument(label)}
              className={`tap min-w-0 rounded-control px-1 text-sm font-semibold transition-colors ${document === label ? "bg-brand text-paper shadow-card" : "text-brand hover:bg-surface"}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="@container rounded-control border border-line bg-paper p-2 sm:p-4">
          <article aria-label={"Ejemplo de " + document.toLowerCase()}
            className="mx-auto max-w-md rounded-sm border border-line bg-surface px-3 py-5 font-[Arial,sans-serif] text-xs leading-normal text-ink shadow-card @min-[17rem]:px-5">
            <div className={`flex flex-col justify-between gap-3 border-b-2 pb-4 @min-[17rem]:flex-row ${quote ? "border-brand" : "border-albaran"}`}>
              <div className="min-w-0 flex-1 space-y-0.5 text-ink-soft">
                <p className={`text-base leading-tight font-bold ${quote ? "text-brand" : "text-albaran"}`}>
                  {company.name || "Nombre de la empresa"}
                </p>
                {company.cif && <p>CIF {company.cif}</p>}
                {company.address && <p>{company.address}</p>}
                {company.phone && <p>Tel. {company.phone}</p>}
              </div>
              <div className="text-ink-soft @min-[17rem]:max-w-[45%] @min-[17rem]:text-right">
                <p className="text-[11px] font-bold text-ink @sm:text-xs">{quote ? "PRESUPUESTO" : "ALBARÁN DE TRABAJO"}</p>
                <p>{quote ? "Nº 2026-001" : "Reforma de cocina"}</p>
                <p>Fecha: 17/12/2026</p>
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-1 text-[10px] tracking-widest text-ink-soft uppercase">Cliente</p>
              <p><span className="mr-3 text-ink-soft">Nombre</span>Residencial Olivo</p>
              <p><span className="mr-3 text-ink-soft">Obra</span>Vivienda 2B</p>
            </div>
            {quote ? (
              <div className="mt-5">
                <p className="mb-2 text-[10px] tracking-widest text-ink-soft uppercase">Reforma de cocina</p>
                <div className="flex justify-between gap-2 border-b border-brand pb-1 font-bold">
                  <span>Descripción</span><span>Importe</span>
                </div>
                <div className="flex justify-between gap-2 py-2">
                  <span>Montaje de muebles</span><span className="whitespace-nowrap">500,00 €</span>
                </div>
                <div className="ml-auto max-w-44 border-t border-line pt-2">
                  <p className="flex justify-between gap-1"><span>IVA (21%)</span>105,00 €</p>
                  <p className="mt-1 flex justify-between gap-1 font-bold text-brand"><span>Total</span>605,00 €</p>
                </div>
              </div>
            ) : (
              <div className="mt-5">
                <p className="mb-1 text-[10px] tracking-widest text-ink-soft uppercase">Trabajo</p>
                <p><span className="mr-3 text-ink-soft">Técnico</span>Alex Martín</p>
                <p><span className="mr-3 text-ink-soft">Inicio</span>17/12/2026 · 08:30</p>
                <p><span className="mr-3 text-ink-soft">Fin</span>17/12/2026 · 12:30</p>
                <p className="mt-4 mb-1 text-[10px] tracking-widest text-ink-soft uppercase">Parte de trabajo</p>
                <p>Montaje de muebles de cocina.</p>
              </div>
            )}
          </article>
        </div>
        <p className="text-xs leading-relaxed text-ink-soft">
          La cabecera refleja tus cambios. El cliente, el trabajo y las cifras son de ejemplo.
        </p>
        <a href="#datos" className="tap inline-flex items-center text-sm font-medium text-brand underline @3xl:hidden">
          Volver a los datos ↑
        </a>
      </Card>
    </section>
  );
}
