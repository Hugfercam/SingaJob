import { readDocumentNote } from "@/lib/email/document-note";
import { apiError, getActor } from "@/lib/api/auth";
import { isOfficeRole } from "@/lib/domain/roles";
import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { isEmailConfigured, sendEmail } from "@/lib/email/client";
import { quoteEmail } from "@/lib/email/templates";
import { buildQuote } from "@/lib/pdf/quote-build";
import { renderQuote } from "@/lib/pdf/render";

/**
 * Envía el presupuesto al cliente con el PDF adjunto.
 *
 * Si sale bien y estaba en borrador, pasa a «enviado» con su fecha: el estado
 * refleja lo que ha pasado de verdad, sin que nadie lo marque a mano.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getActor();

  if (!actor) {
    return apiError(401, "Tu sesión ha caducado. Vuelve a entrar.");
  }

  if (!isOfficeRole(actor.role)) return apiError(403, "Solo oficina puede enviar presupuestos.");
  const note = await readDocumentNote(request);
  if (note === null) return apiError(400, "Revisa el mensaje del correo. Admite hasta 600 caracteres.");

  const { id } = await params;
  const built = await buildQuote({ companyId: actor.companyId, quoteId: id });

  if (!built) {
    return apiError(404, "Ese presupuesto no existe.");
  }

  if (built.status === "ACCEPTED" || built.status === "REJECTED") {
    return apiError(
      400,
      "Este presupuesto ya está decidido: no se envía otra vez.",
    );
  }

  if (!built.clientEmail) {
    return apiError(
      400,
      "El cliente no tiene email. Añádelo en su ficha para poder enviarlo.",
    );
  }

  if (!isEmailConfigured()) {
    return apiError(503, "El envío de correo no está configurado en este servidor.");
  }

  const pdf = await renderQuote(built.data);

  const result = await sendEmail({
    to: built.clientEmail,
    content: quoteEmail({
      note,
      companyName: built.data.companyName,
      companyPhone: built.data.companyPhone,
      companyAddress: built.data.companyAddress,
      brand: built.data.brand,
      thanks: built.data.thanks,
      footer: built.data.footer,
      clientName: built.clientName,
      title: built.data.title,
      number: built.data.number,
      total: built.data.total,
      validUntil: built.data.validUntil,
    }),
    attachments: [{ filename: built.fileName, content: pdf.toString("base64") }],
  });

  if (!result.ok) {
    return apiError(502, `No se pudo enviar el presupuesto (${result.message}).`);
  }

  if (built.status === "DRAFT") {
    await getPrisma().quote.updateMany({
      where: { id, ...tenantScope(actor.companyId) },
      data: { status: "SENT", sentAt: new Date() },
    });
  }

  return Response.json({ ok: true, to: built.clientEmail });
}
