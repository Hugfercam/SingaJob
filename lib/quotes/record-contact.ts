"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/db";
import { readField } from "@/lib/forms";
import { tenantScope } from "@/lib/domain/tenant";
import { Role } from "@/lib/generated/prisma/client";
import { canFollowUp } from "./follow-up";

const changed = "El presupuesto o su seguimiento ha cambiado. Recarga la ficha para revisarlo.";

export async function recordQuoteContact(form: FormData) {
  const { company, user } = await requireRole(Role.ADMIN, Role.MANAGER);
  const scope = tenantScope(company.id);
  const id = readField(form, "quoteId");
  const kind = readField(form, "kind");
  const note = readField(form, "note");
  if (!id || !form.has("previous") || !["CALL", "EMAIL", "WHATSAPP"].includes(kind) || note.length > 1000) {
    return { error: "Revisa el canal y el comentario (máximo 1000 caracteres)." };
  }

  try {
    const clientId = await getPrisma().$transaction(async tx => {
      const quote = await tx.quote.findFirst({
        where: { ...scope, id, client: scope },
        select: {
          number: true, clientId: true, status: true, sentAt: true, convertedWorkOrderId: true,
          followUps: { where: scope, select: { id: true }, orderBy: [{ occurredAt: "desc" }, { id: "desc" }], take: 1 },
        },
      });
      if (!quote || !canFollowUp(quote) || (quote.followUps[0]?.id ?? "") !== readField(form, "previous")) return null;

      const now = new Date();
      await tx.clientNote.create({ data: {
        ...scope, clientId: quote.clientId, quoteId: id, authorId: user.id, occurredAt: now,
        kind: kind === "CALL" ? "CALL" : kind === "EMAIL" ? "EMAIL" : "WHATSAPP",
        body: "Presupuesto " + quote.number + " · " + (note || "Seguimiento realizado"),
      } });
      // El contacto es de este presupuesto. Se conserva cualquier cita del cliente.
      await tx.client.update({
        where: { ...scope, id: quote.clientId }, data: { lastContactAt: now },
      });
      return quote.clientId;
    }, { isolationLevel: "Serializable" });
    if (!clientId) return { error: changed };
    for (const path of ["/clientes", "/clientes/" + clientId, "/clientes/comercial",
      "/clientes/comercial/agenda", "/presupuestos/" + id]) revalidatePath(path);
    return { ok: true };
  } catch (error) {
    if ((error as { code?: string }).code === "P2034") return { error: changed };
    return { error: "No se pudo confirmar el registro. Recarga antes de repetirlo." };
  }
}
