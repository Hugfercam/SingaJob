import { documentColors } from "@/lib/company/brand";
import type { PdfBrand } from "@/lib/pdf/brand";
import { escapeHtml as esc } from "./html";
import type { EmailContent } from "./templates";

type Sender = {
  companyName: string;
  clientName: string;
  companyPhone?: string | null;
  companyAddress?: string | null;
  brand?: PdfBrand | null;
  thanks?: string | null;
  footer?: string | null;
  note?: string;
  /** Solo para la vista local aislada, sin petición de imagen externa. */
  previewLogo?: string;
};

const date = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" });

function documentEmail(sender: Sender, doc: {
  subject: string; heading: string; title: string; message: string; details: string[]; fallback: string;
}): EmailContent {
  const { companyName, clientName, companyAddress, companyPhone, thanks, footer, brand, note } = sender;
  const { fill, heading, accent, custom } = documentColors(brand, doc.fallback);
  const bytes = custom && brand?.logo ? Buffer.from(brand.logo) : null;
  const inline = bytes?.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
    ? { filename: "logotipo.png", content: bytes.toString("base64"), content_type: "image/png", content_id: "logo-empresa" }
    : undefined;
  const logoSrc = inline ? "cid:" + inline.content_id :
    custom && sender.previewLogo && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(sender.previewLogo)
      ? sender.previewLogo : null;
  const contact = [companyPhone && "Tel. " + companyPhone, companyAddress].filter((v): v is string => !!v);
  const subject = doc.subject.replace(/[\r\n]+/g, " ");
  const text = [
    "Hola, " + clientName + ".", doc.message, note,
    [doc.heading, doc.title, ...doc.details].join("\n"),
    thanks, [companyName, ...contact, footer].filter(Boolean).join("\n"),
  ].filter(Boolean).join("\n\n");

  const html = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;background:#F7F4ED">
  <div style="display:none;max-height:0;overflow:hidden">${esc(companyName)} · ${esc(doc.title)} · PDF adjunto</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F4ED;table-layout:fixed">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;table-layout:fixed;overflow-wrap:anywhere;word-wrap:break-word;font:15px/1.5 Arial,sans-serif;color:#1C2534;background:#FFFFFF;border:1px solid #E3DED3;border-radius:14px">
        <tr><td bgcolor="${fill.backgroundColor}" style="padding:20px 24px;border-radius:13px 13px 0 0;border-bottom:5px solid ${accent}">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed">
            <tr>
              ${logoSrc ? `<td width="84" style="padding-right:12px"><div style="background:white;padding:6px;border-radius:8px"><img width="72" alt="" src="${logoSrc}" style="display:block;width:72px;height:auto;max-height:72px;object-fit:contain;border:0"></div></td>` : ""}
              <td style="font:bold 21px/1.2 Georgia,serif;color:${fill.color};overflow-wrap:anywhere">${esc(companyName)}</td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:24px">
          <h1 style="font:bold 25px/1.2 Georgia,serif;margin:0 0 18px;color:${heading}">${esc(doc.heading)}</h1>
          <p style="margin:0 0 10px">Hola, <strong>${esc(clientName)}</strong>.</p>
          <p style="margin:0 0 14px">${esc(doc.message)}</p>
          ${note ? `<p style="margin:0 0 16px">${esc(note).replace(/\n/g, "<br>")}</p>` : ""}
          <div style="padding:16px;background:#F7F5F0;border-left:4px solid ${accent};border-radius:5px">
            <p style="margin:0 0 6px;font-size:11px;letter-spacing:1px;font-weight:bold">PDF ADJUNTO</p>
            <p style="margin:0;font-size:18px;font-weight:bold">${esc(doc.title)}</p>
            ${doc.details.map(line => `<p style="margin:6px 0 0">${esc(line)}</p>`).join("")}
          </div>
          ${thanks ? `<p style="margin:20px 0 0">${esc(thanks)}</p>` : ""}
          <div style="margin-top:20px;padding-top:16px;border-top:1px solid #DBE2E7">
            <strong style="color:${heading}">${esc(companyName)}</strong>
            ${contact.map(line => `<p style="margin:3px 0 0;font-size:14px;color:#525865">${esc(line)}</p>`).join("")}
            ${footer ? `<p style="margin:10px 0 0;font-size:13px;color:#525865">${esc(footer)}</p>` : ""}
          </div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
  return { subject, html, text, ...(inline ? { inline } : {}) };
}

export function albaranEmail(input: Sender & { workOrderTitle: string; date: Date }) {
  return documentEmail(input, {
    subject: `Tu albarán de ${input.workOrderTitle} · ${input.companyName}`,
    heading: "Albarán de trabajo", title: input.workOrderTitle,
    message: "En el PDF adjunto encontrarás el detalle del trabajo realizado.",
    details: ["Fecha del trabajo · " + date.format(input.date)], fallback: "#14532D",
  });
}

export function quoteEmail(input: Sender & { title: string; number: string; total: string; validUntil: Date | null }) {
  return documentEmail(input, {
    subject: `Presupuesto ${input.number} · ${input.title} · ${input.companyName}`,
    heading: "Presupuesto " + input.number, title: input.title,
    message: "En el PDF adjunto encontrarás el desglose de tu presupuesto.",
    details: ["Total · " + input.total, ...(input.validUntil ? ["Es válido hasta el " + date.format(input.validUntil) + "."] : [])],
    fallback: "#002C69",
  });
}
