import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Brand } from "@/lib/company/brand";
import { emptyCommercial, type CommercialDraft } from "@/lib/company/commercial";
import { sampleDocument, type CompanyIdentity } from "@/lib/company/sample";
import { samplePdf } from "@/lib/company/sample-pdf";
import { Button, Card, SectionTitle } from "@/components/ui/primitives";
import { SampleEmail, SampleSheet } from "./sample-sheet";

export type { CompanyIdentity } from "@/lib/company/sample";

function Toggle({ label, options, second, change }: {
  label: string; options: [string, string]; second: boolean; change: (next: boolean) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-control bg-paper p-1">
      {options.map((name, index) => (
        <button type="button" key={name} aria-pressed={second === Boolean(index)}
          onClick={() => change(Boolean(index))}
          className="tap flex-auto rounded-control px-2 text-sm font-semibold text-brand hover:bg-surface aria-pressed:bg-brand aria-pressed:text-paper">
          {name}
        </button>
      ))}
    </div>
  );
}

// Conservar el ancho simulado incluso en teléfonos pequeños o con modo obra.
function SampleFrame({ width, children }: { width: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const parent = box.current;
    const child = surface.current;
    if (!parent || !child || !width) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) child.style.zoom = String(Math.min(1, entry.contentRect.width / width));
    });
    observer.observe(parent);
    return () => {
      observer.disconnect();
      child.style.zoom = "";
    };
  }, [width]);

  return (
    <div ref={box} className="min-w-0 overflow-x-auto rounded-control border border-line bg-brand-soft p-2 @xl:p-4">
      <div ref={surface} className="@container mx-auto" style={{ width: width || "100%" }}>
        {children}
      </div>
    </div>
  );
}

type Props = {
  company: CompanyIdentity;
  dirty?: boolean;
  commercial?: CommercialDraft;
  brand?: Brand;
};

export function DocumentPreview({ company, dirty, brand, commercial = emptyCommercial }: Props) {
  const [order, setOrder] = useState(false);
  const [email, setEmail] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const data = sampleDocument(company, commercial);

  useEffect(() => {
    if (expanded) dialog.current?.showModal();
  }, [expanded]);

  async function download() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("kind", order ? "order" : "quote");
      for (const [key, value] of Object.entries({ ...company, ...commercial })) form.set(key, value);
      if (brand) {
        form.set("primary", brand.primary);
        form.set("secondary", brand.secondary);
        if (brand.logo) {
          if (!/^data:image\/(png|jpeg|webp);base64,/.test(brand.logo)) throw new Error();
          form.set("logo", await (await fetch(brand.logo)).blob(), "logo");
        }
      }
      const result = await samplePdf(form);
      if (!result.bytes) {
        setError(result.error);
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([result.bytes], { type: "application/pdf" }));
      link.download = order ? "muestra-albaran.pdf" : "muestra-presupuesto.pdf";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch {
      setError("No se pudo generar la muestra. Comprueba tu conexión y vuelve a intentarlo.");
    } finally {
      setBusy(false);
    }
  }

  function studio(large: boolean) {
    return (
      <>
        <div className={large ? "sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 bg-surface py-1" : "flex flex-wrap items-center justify-between gap-2"}>
          <SectionTitle>Vista previa</SectionTitle>
          {dirty && <span className="text-sm font-medium text-warn">Sin guardar</span>}
          <Button type="button" size="sm" variant="secondary" onClick={() => {
            if (large) dialog.current?.close();
            else {
              setMobile(window.innerWidth < 840);
              setExpanded(true);
            }
          }}>{large ? "Cerrar" : "Ampliar"}</Button>
        </div>
        <Toggle label="Tipo de documento" options={["Presupuesto", "Albarán"]} second={order} change={setOrder} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Toggle label="Contenido" options={["Documento", "Correo"]} second={email} change={setEmail} />
          {large && <Toggle label="Ancho de la muestra" options={["Escritorio", "Móvil"]} second={mobile} change={setMobile} />}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 flex-1 basis-40 text-xs leading-relaxed text-ink-soft">
            Muestra con tus cambios. No guarda datos ni envía correos.
          </p>
          <Button type="button" size="sm" onClick={download} disabled={busy}>
            {busy ? "Preparando…" : "Descargar PDF de prueba"}
          </Button>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <SampleFrame width={large ? (mobile ? 375 : 760) : (email ? 375 : 0)}>
          {email ? <SampleEmail data={data} brand={brand} quote={!order} /> :
            <SampleSheet data={data} brand={brand} quote={!order} />}
        </SampleFrame>
        <p className="text-xs text-ink-soft">
          {email ? "El aspecto puede variar según la aplicación de correo." : "Vista adaptada a la pantalla. Descarga el PDF para comprobar los saltos de página."}
        </p>
      </>
    );
  }

  return (
    <section id="documentos" className="min-w-0 scroll-mt-32">
      <Card className="flex min-w-0 flex-col gap-3 p-panel">
        {studio(false)}
      </Card>
      <dialog ref={dialog} onClose={() => setExpanded(false)} aria-label="Vista previa ampliada"
        className="m-auto max-h-[96dvh] w-[min(96vw,56rem)] rounded-card bg-surface p-panel text-ink backdrop:bg-brand/60">
        {expanded && <div className="flex min-w-0 flex-col gap-3">{studio(true)}</div>}
      </dialog>
    </section>
  );
}
