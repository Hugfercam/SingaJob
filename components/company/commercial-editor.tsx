import { Card, Field, SectionTitle, controlClass } from "@/components/ui/primitives";
import { limits, type CommercialDraft } from "@/lib/company/commercial";

export function CommercialEditor({ value, change }: {
  value: CommercialDraft;
  change: (next: CommercialDraft) => void;
}) {
  function field(key: keyof CommercialDraft) {
    return {
      id: key, value: value[key], className: controlClass + " min-w-0",
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        change({ ...value, [key]: event.target.value }),
    };
  }
  return (
    <Card className="flex flex-col gap-4 p-panel @xl:p-6">
      <SectionTitle>Condiciones comerciales</SectionTitle>
      <p className="text-sm text-ink-soft">
        Son opcionales. Al crear un presupuesto podrás cambiar la fecha y las condiciones para ese cliente.
      </p>
      <Field label="Validez en días" htmlFor="validityDays" hint="De 1 a 365 días. Déjalo vacío si no quieres proponer una fecha.">
        <input {...field("validityDays")} inputMode="numeric" maxLength={3} placeholder="Sin fecha" />
      </Field>
      <Field label="Forma de pago" htmlFor="payment" hint={value.payment.length + " / " + limits.payment}>
        <textarea {...field("payment")} rows={3} maxLength={limits.payment} placeholder="Indica los plazos y el método de pago." />
      </Field>
      <Field label="Garantías" htmlFor="warranty" hint={value.warranty.length + " / " + limits.warranty}>
        <textarea {...field("warranty")} rows={3} maxLength={limits.warranty} placeholder="Describe la cobertura de los trabajos." />
      </Field>
      <hr className="border-line" />
      <SectionTitle>Presupuestos y albaranes</SectionTitle>
      <p className="text-sm text-ink-soft">Se copian al crear el presupuesto o el parte y aparecen en el PDF y el correo. Los anteriores se conservan.</p>
      <Field label="Agradecimiento" htmlFor="thanks" hint="Al final del documento. Hasta 160 caracteres.">
        <input {...field("thanks")} maxLength={limits.thanks} placeholder="Gracias por confiar en nuestro equipo." />
      </Field>
      <Field label="Pie de página" htmlFor="footer" hint="En todas las páginas. Hasta 120 caracteres.">
        <input {...field("footer")} maxLength={limits.footer} placeholder="Web o datos de contacto" />
      </Field>
    </Card>
  );
}
