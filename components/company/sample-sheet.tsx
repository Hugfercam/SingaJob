import Image from "next/image";
import { defaultBrand, documentColors, type Brand } from "@/lib/company/brand";
import { sampleDate, sampleSignatures, type sampleDocument } from "@/lib/company/sample";
import { albaranEmail, quoteEmail } from "@/lib/email/documents";

type Props = { data: ReturnType<typeof sampleDocument>; brand?: Brand; quote: boolean };

export function SampleEmail({ data, brand, quote }: Props) {
  const sender = {
    ...data, brand: brand ? { primary: brand.primary, secondary: brand.secondary, logo: null } : null,
    previewLogo: brand?.logo ?? undefined,
  };
  const message = quote ? quoteEmail(sender) : albaranEmail({ ...sender, workOrderTitle: data.title });
  return (
    <div className="overflow-hidden rounded-control border border-line bg-surface shadow-card">
      <p className="border-b border-line p-3 text-sm font-medium">{message.subject}</p>
      <iframe title="Ejemplo de correo al cliente" sandbox="" referrerPolicy="no-referrer"
        className="block h-[min(65dvh,48rem)] w-full border-0" srcDoc={message.html} />
    </div>
  );
}

export function SampleSheet({ data, brand, quote }: Props) {
  const { accent, fill, heading } = documentColors(brand, quote ? defaultBrand.primary : "#14532D");
  return (
    <article aria-label={quote ? "Ejemplo de presupuesto" : "Ejemplo de albarán"}
      className="rounded-sm border border-line bg-surface px-3 py-5 font-[Arial,sans-serif] text-xs leading-normal text-ink shadow-card @min-[17rem]:px-5 @xl:p-8 @xl:text-sm">
      <div className="flex flex-col justify-between gap-3 border-b-2 pb-4 @min-[17rem]:flex-row" style={{ borderColor: accent }}>
        <div className="min-w-0 flex-1 space-y-0.5 text-ink-soft">
          {brand?.logo && <Image src={brand.logo} unoptimized alt="" width={128} height={54}
            className="mb-2 h-12 w-full max-w-32 object-contain object-left" />}
          <p style={{ color: heading }} className="text-base leading-tight font-bold">{data.companyName}</p>
          {data.companyCif && <p>CIF {data.companyCif}</p>}
          {data.companyAddress && <p>{data.companyAddress}</p>}
          {data.companyPhone && <p>Tel. {data.companyPhone}</p>}
        </div>
        <div className="text-ink-soft @min-[17rem]:max-w-[45%] @min-[17rem]:text-right">
          <p style={brand ? fill : { color: heading }} className="mb-1 rounded-sm px-2 py-1 text-[11px] font-bold @sm:text-xs">
            {quote ? "PRESUPUESTO" : "ALBARÁN DE TRABAJO"}
          </p>
          {quote && <p>Nº {data.number}</p>}
          <p>{sampleDate}</p>
        </div>
      </div>
      <p className="my-3 font-display text-lg font-bold" style={{ color: heading }}>{data.title}</p>
      <div className="grid gap-2 rounded-sm bg-paper p-3 @xs:grid-cols-2">
        <div><p className="text-[10px] tracking-wide uppercase">Cliente</p><strong>{data.clientName}</strong></div>
        <div>
          <p className="text-[10px] tracking-wide uppercase">{quote ? "Obra" : "Trabajo"}</p>
          <strong>{quote ? data.projectName : data.technicianName}</strong>
          {quote && data.validUntil && <p>Válido hasta el {data.validUntil.toLocaleDateString("es-ES", { timeZone: "UTC" })}</p>}
          {!quote && <p>08:30 – 12:30 · {data.projectName}</p>}
        </div>
      </div>
      {!quote && <p className="mt-3">{data.fields[0].value}</p>}
      <p className="mt-4 mb-2 font-bold" style={{ color: heading }}>{quote ? "Detalle del presupuesto" : "Materiales y mano de obra"}</p>
      <div style={fill} className="flex justify-between gap-2 px-2 py-1 font-bold">
        <span>Descripción</span><span>Importe</span>
      </div>
      {data.lines.map(line => (
        <div key={line.kind} className="flex justify-between gap-2 border-b border-line px-2 py-2">
          <div>{line.description}<p className="text-ink-soft">{line.quantity} × {line.unitPrice} · {line.kind}</p></div>
          <strong className="whitespace-nowrap">{line.total}</strong>
        </div>
      ))}
      <div className="ml-auto max-w-48 pt-2">
        {quote && <>
          <p className="flex justify-between gap-1"><span>Subtotal</span>{data.subtotal}</p>
          <p className="flex justify-between gap-1"><span>IVA ({data.taxRate}%)</span>{data.tax}</p>
        </>}
        <p style={fill} className="mt-1 flex justify-between gap-1 rounded-sm p-2 font-bold"><span>Total</span>{quote ? data.total : data.linesTotal}</p>
      </div>
      {quote ? <>
        <p className="mt-4 text-ink-soft">{data.notes}</p>
        {data.terms && <div className="mt-4">
          <p className="mb-1 font-bold" style={{ color: heading }}>Condiciones</p>
          <p className="whitespace-pre-line">{data.terms}</p>
        </div>}
      </> : <div className="mt-4 grid grid-cols-2 gap-2">
        {sampleSignatures.map(({ label, path }) => (
          <div key={label} className="rounded-sm border border-line p-2">
            <svg aria-hidden="true" viewBox="0 0 210 70" className="mx-auto max-h-14 w-full">
              <path d={path} fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            <strong>{label}</strong><p>Firma simulada</p>
          </div>
        ))}
      </div>}
      {data.thanks && <p className="mt-4 bg-paper p-2 text-center font-bold" style={{ color: heading }}>{data.thanks}</p>}
      <div className="mt-4 border-t pt-2 text-[10px] text-ink-soft" style={{ borderColor: accent }}>
        {data.footer && <p className="font-bold">{data.footer}</p>}
        <p>{data.companyName} · {sampleDate}</p>
      </div>
    </article>
  );
}
