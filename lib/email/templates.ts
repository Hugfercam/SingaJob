import { escapeHtml } from "./html";

/**
 * Plantillas de correo.
 *
 * Son funciones puras: reciben datos y devuelven asunto, HTML y texto. Así se
 * pueden probar sin red y sin servidor de correo.
 */

const BRAND = "#002C69";
const ACCENT = "#029F91";
const PAPER = "#F7F4ED";

function layout({
  preview,
  eyebrow,
  title,
  body,
  cta,
}: {
  preview: string;
  eyebrow: string;
  title: string;
  body: string[];
  cta?: { label: string; url: string };
}): string {
  const paragraphs = body
    .map(
      (paragraph) =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#1C1A17">${paragraph}</p>`,
    )
    .join("");

  const button = cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 8px">
         <tr><td style="border-radius:10px;background:${BRAND}">
           <a href="${cta.url}" style="display:inline-block;padding:13px 22px;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:bold;color:${PAPER};text-decoration:none;border-radius:10px">${escapeHtml(cta.label)}</a>
         </td></tr>
       </table>
       <p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#57534E;word-break:break-all">
         Si el botón no funciona, copia este enlace:<br />${cta.url}
       </p>`
    : "";

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:${PAPER}">
    <span style="display:none;visibility:hidden;opacity:0;height:0;width:0">${escapeHtml(preview)}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};padding:28px 16px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border-radius:14px;border:1px solid #E3DED3;overflow:hidden">
          <tr><td style="background:${BRAND};padding:18px 24px">
            <span style="font-family:Georgia,'Times New Roman',serif;font-size:19px;font-weight:bold;color:${PAPER}">SignaJob</span>
          </td></tr>
          <tr><td style="padding:26px 24px 6px">
            <p style="margin:0 0 6px;font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:${ACCENT};font-weight:bold">${escapeHtml(eyebrow)}</p>
            <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#1C1A17">${escapeHtml(title)}</h1>
            ${paragraphs}
            ${button}
          </td></tr>
          <tr><td style="padding:18px 24px 22px">
            <p style="margin:0;font-size:11px;line-height:1.5;color:#57534E">
              Este correo lo envía SignaJob porque alguien de tu empresa te ha invitado o lo has pedido tú.
            </p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

export type EmailContent = { subject: string; html: string; text: string };

export function invitationEmail({
  companyName,
  inviterName,
  roleLabel,
  link,
  expiresAt,
}: {
  companyName: string;
  inviterName: string;
  roleLabel: string;
  link: string;
  expiresAt: Date;
}): EmailContent {
  const date = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
  }).format(expiresAt);

  const subject = `${inviterName} te invita a ${companyName} en SignaJob`;

  const text = [
    `${inviterName} te invita a unirte a ${companyName} en SignaJob como ${roleLabel}.`,
    "",
    `Acepta la invitación aquí: ${link}`,
    "",
    `El enlace caduca el ${date}.`,
  ].join("\n");

  const html = layout({
    preview: `${inviterName} te invita a ${companyName} en SignaJob`,
    eyebrow: "Invitación",
    title: `Te esperan en ${companyName}`,
    body: [
      `<strong>${escapeHtml(inviterName)}</strong> te invita a unirte a ${escapeHtml(companyName)} en SignaJob como ${escapeHtml(roleLabel)}.`,
      "Allí podrás rellenar partes, añadir fotos y firmar el trabajo desde el móvil.",
      `La invitación caduca el ${escapeHtml(date)}.`,
    ],
    cta: { label: "Aceptar invitación", url: escapeHtml(link) },
  });

  return { subject, html, text };
}

export function passwordResetEmail({
  name,
  link,
  expiresAt,
}: {
  name: string;
  link: string;
  expiresAt: Date;
}): EmailContent {
  const date = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(expiresAt);

  const subject = "Cambiar tu contraseña de SignaJob";

  const text = [
    `Hola ${name}:`,
    "",
    "Has pedido cambiar la contraseña de SignaJob.",
    `Abre este enlace: ${link}`,
    "",
    `Caduca el ${date}. Si no lo has pedido tú, ignora este correo: tu contraseña no cambia.`,
  ].join("\n");

  const html = layout({
    preview: "Enlace para cambiar tu contraseña de SignaJob",
    eyebrow: "Seguridad",
    title: "Cambiar tu contraseña",
    body: [
      `Hola <strong>${escapeHtml(name)}</strong>:`,
      "Has pedido cambiar la contraseña de tu cuenta de SignaJob.",
      `El enlace caduca el ${escapeHtml(date)}. Si no lo has pedido tú, ignora este correo: tu contraseña no cambia.`,
    ],
    cta: { label: "Cambiar contraseña", url: escapeHtml(link) },
  });

  return { subject, html, text };
}
export function albaranEmail({
  companyName,
  clientName,
  workOrderTitle,
  date,
}: {
  companyName: string;
  clientName: string;
  workOrderTitle: string;
  date: Date;
}): EmailContent {
  const day = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

  const subject = `Tu albarán de ${workOrderTitle} · ${companyName}`;

  const text = [
    `Hola ${clientName}:`,
    "",
    `Adjuntamos el albarán de «${workOrderTitle}», del ${day}, con las firmas, las fotos del trabajo y la ubicación.`,
    "",
    `Cualquier duda, responde a este correo.`,
    "",
    companyName,
  ].join("\n");

  const html = layout({
    preview: `Albarán de ${workOrderTitle}`,
    eyebrow: "Albarán",
    title: "Aquí tienes tu albarán",
    body: [
      `Hola <strong>${escapeHtml(clientName)}</strong>:`,
      `Adjuntamos el albarán de «${escapeHtml(workOrderTitle)}», del ${escapeHtml(day)}, con las firmas, las fotos del trabajo y la ubicación.`,
      "Lo llevas en el archivo PDF adjunto. Si algo no cuadra, responde a este correo y lo revisamos.",
      `<strong>${escapeHtml(companyName)}</strong>`,
    ],
  });

  return { subject, html, text };
}
export function quoteEmail({
  companyName,
  clientName,
  title,
  number,
  total,
  validUntil,
}: {
  companyName: string;
  clientName: string;
  title: string;
  number: string;
  total: string;
  validUntil: Date | null;
}): EmailContent {
  const limit = validUntil
    ? new Intl.DateTimeFormat("es-ES", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(validUntil)
    : null;

  const subject = `Presupuesto ${number} · ${title}`;

  const text = [
    `Hola ${clientName}:`,
    "",
    `Te enviamos el presupuesto «${title}» (Nº ${number}) por un total de ${total}.`,
    ...(limit ? [`Es válido hasta el ${limit}.`] : []),
    "",
    "Va adjunto en PDF. Cualquier duda, responde a este correo.",
    "",
    companyName,
  ].join("\n");

  const html = layout({
    preview: `Presupuesto ${number}: ${title}`,
    eyebrow: "Presupuesto",
    title: `Presupuesto ${escapeHtml(number)}`,
    body: [
      `Hola <strong>${escapeHtml(clientName)}</strong>:`,
      `Te enviamos el presupuesto «${escapeHtml(title)}» por un total de <strong>${escapeHtml(total)}</strong>.`,
      ...(limit ? [`Es válido hasta el ${escapeHtml(limit)}.`] : []),
      "Va adjunto en PDF. Si algo no cuadra, responde a este correo y lo revisamos.",
      `<strong>${escapeHtml(companyName)}</strong>`,
    ],
  });

  return { subject, html, text };
}
