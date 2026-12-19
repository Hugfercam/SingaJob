"use client";

import { useState, useTransition } from "react";
import { Button, buttonClass, controlClass } from "@/components/ui/primitives";
import { recordQuoteContact } from "@/lib/quotes/record-contact";

export function ContactForm({ id, previous, draft, whatsapp, email, subject, phone }: {
  id: string;
  previous: string;
  draft: string;
  whatsapp: string | null;
  email: string | null;
  subject: string;
  phone: string | null;
}) {
  const [message, setMessage] = useState(draft);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const text = encodeURIComponent(message.trim());
  const secondary = buttonClass({ variant: "secondary", size: "sm" });

  return (
    <div className="mt-4 grid gap-4 @3xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <label className="text-sm font-semibold text-brand">Mensaje sugerido
          <textarea value={message} onChange={event => setMessage(event.target.value)} maxLength={1500}
            className={controlClass + " mt-2 min-h-44 font-normal"} rows={7} />
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {whatsapp && text && <a className={secondary} target="_blank" rel="noreferrer"
            href={whatsapp + "?text=" + text}>Abrir WhatsApp</a>}
          {email && text && <a className={secondary}
            href={`mailto:${encodeURIComponent(email).replace("%40", "@")}?subject=${encodeURIComponent(subject)}&body=${text}`}>Abrir correo</a>}
          {phone && <a className={secondary} href={phone}>Llamar</a>}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-ink-soft">
          {(!email && !whatsapp) && "Puedes copiar el texto y actualizar los datos de contacto en Clientes. "}
          Revisa el borrador y envíalo desde tu aplicación. Abrirlo no registra el contacto ni adjunta el PDF.
        </p>
      </div>
      <form className="min-w-0 rounded-control bg-paper p-3" onSubmit={event => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        data.set("quoteId", id);
        data.set("previous", previous);
        setError("");
        setSaved(false);
        start(async () => {
          try {
            const result = await recordQuoteContact(data);
            if (result.error) return setError(result.error);
            form.reset();
            setSaved(true);
          } catch {
            setError("Comprueba la conexión y recarga antes de repetir el registro.");
          }
        });
      }}>
        <fieldset className="grid min-w-0 gap-3 text-sm" disabled={pending}>
          <legend className="mb-2 font-semibold text-brand">Registrar contacto realizado</legend>
          <label>Canal utilizado
            <select className={controlClass} name="kind" required defaultValue="">
              <option value="" disabled>Elige un canal</option>
              <option value="CALL">Llamada</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="EMAIL">Correo</option>
            </select>
          </label>
          <label>Comentario interno
            <textarea name="note" maxLength={1000} rows={3} className={controlClass} placeholder="Opcional" />
          </label>
          <Button type="submit" size="sm">{pending ? "Registrando…" : "Registrar contacto"}</Button>
          <p className="text-xs text-ink-soft">Pausa los avisos de este presupuesto durante 7 días y conserva las citas del cliente.</p>
          {error && <p role="alert" className="text-danger">{error}</p>}
          {saved && <p role="status" className="font-semibold text-ok">Contacto registrado en la ficha del cliente.</p>}
        </fieldset>
      </form>
    </div>
  );
}
