import type { EmailContent } from "./templates";

/**
 * Envío de correo con Resend.
 *
 * Sin `RESEND_API_KEY` no se envía nada y se devuelve el motivo: la aplicación
 * sigue funcionando y quien llama decide qué mostrar (por ejemplo, el enlace
 * copiable de la invitación).
 *
 * Se habla con la API por `fetch` a propósito: una dependencia menos.
 */

export type SendResult =
  | { ok: true; id: string }
  | { ok: false; reason: "not_configured" | "rejected" | "network"; message: string };

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export type EmailAttachment = {
  /** Nombre que verá quien lo recibe, con extensión. */
  filename: string;
  /** Contenido en base64: la API de Resend no acepta binario directo. */
  content: string;
};

export async function sendEmail({
  to,
  content,
  attachments,
}: {
  to: string;
  content: EmailContent;
  attachments?: EmailAttachment[];
}): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    return {
      ok: false,
      reason: "not_configured",
      message: "El envío de correo no está configurado.",
    };
  }

  const files = content.inline ? [...(attachments ?? []), content.inline] : attachments;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: content.subject,
        html: content.html,
        text: content.text,
        ...(files?.length ? { attachments: files } : {}),
        ...(process.env.EMAIL_REPLY_TO
          ? { reply_to: process.env.EMAIL_REPLY_TO }
          : {}),
      }),
    });

    if (!response.ok) {
      const raw = await response.text().catch(() => "");
      let detail = raw.trim();

      // Resend devuelve `{ "message": "..." }`; se muestra ese texto y no el JSON.
      try {
        const parsed = JSON.parse(raw) as { message?: string };
        if (parsed.message) {
          detail = parsed.message;
        }
      } catch {
        // Sin JSON válido se usa el texto tal cual.
      }

      return {
        ok: false,
        reason: "rejected",
        message: `${response.status}: ${detail.slice(0, 160) || "sin detalle"}`,
      };
    }

    const data = (await response.json().catch(() => ({}))) as { id?: string };

    return { ok: true, id: data.id ?? "" };
  } catch (error) {
    return {
      ok: false,
      reason: "network",
      message: error instanceof Error ? error.message : "Error de red.",
    };
  }
}
