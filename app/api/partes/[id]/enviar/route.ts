import { readDocumentNote } from "@/lib/email/document-note";
import { apiError, getActor } from "@/lib/api/auth";
import { isEmailConfigured, sendEmail } from "@/lib/email/client";
import { albaranEmail } from "@/lib/email/templates";
import { buildAlbaran } from "@/lib/pdf/build";
import { renderAlbaran } from "@/lib/pdf/render";

/**
 * Envía el albarán al cliente por correo, con el PDF adjunto.
 *
 * Hace falta conexión: encolar un envío de correo haría que el cliente recibiera
 * el albarán a destiempo, o dos veces. Por eso no pasa por la cola offline.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getActor();

  if (!actor) {
    return apiError(401, "Tu sesión ha caducado. Vuelve a entrar.");
  }

  const note = await readDocumentNote(request);
  if (note === null) return apiError(400, "Revisa el mensaje del correo. Admite hasta 600 caracteres.");

  const { id } = await params;
  const built = await buildAlbaran({
    companyId: actor.companyId,
    viewer: { role: actor.role, userId: actor.userId },
    workOrderId: id,
  });

  if (!built) {
    return apiError(404, "Ese parte no existe.");
  }

  if (built.status !== "COMPLETED") {
    return apiError(400, "Solo se puede enviar el albarán de un parte completado.");
  }

  if (!built.clientEmail) {
    return apiError(
      400,
      "El cliente no tiene email. Añádelo en su ficha para poder enviárselo.",
    );
  }

  if (!isEmailConfigured()) {
    return apiError(
      503,
      "El envío de correo no está configurado en este servidor.",
    );
  }

  const pdf = await renderAlbaran(built.data);

  const result = await sendEmail({
    to: built.clientEmail,
    content: albaranEmail({
      note,
      companyName: built.data.companyName,
      companyPhone: built.data.companyPhone,
      companyAddress: built.data.companyAddress,
      brand: built.data.brand,
      thanks: built.data.thanks,
      footer: built.data.footer,
      clientName: built.clientName,
      workOrderTitle: built.data.title,
      date: built.data.documentDate,
    }),
    attachments: [
      {
        filename: built.fileName,
        content: pdf.toString("base64"),
      },
    ],
  });

  if (!result.ok) {
    return apiError(502, `No se pudo enviar el albarán (${result.message}).`);
  }

  return Response.json({ ok: true, to: built.clientEmail });
}
