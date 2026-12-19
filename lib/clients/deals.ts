"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/guards";
import { getPrisma, isUniqueViolation } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { readField } from "@/lib/forms";
import { Role } from "@/lib/generated/prisma/client";
import { parseCents } from "@/lib/work-orders/money";
import { isStage } from "./pipeline";

export async function saveDeal(form: FormData) {
  const { company } = await requireRole(Role.ADMIN, Role.MANAGER);
  const scope = tenantScope(company.id);
  const id = readField(form, "id");
  const stage = readField(form, "stage");
  const operation = readField(form, "operation");
  const version = Number(readField(form, "version"));
  if (!isStage(stage) || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)
    || !["create", "edit", "move"].includes(operation)
    || !readField(form, "version") || !Number.isSafeInteger(version) || version < 0 || version > 2147483646) {
    return { error: "Revisa la oportunidad y su etapa." };
  }

  const db = getPrisma();
  let details;
  if (operation !== "move") {
    const title = readField(form, "title");
    const clientId = readField(form, "clientId");
    const quoteId = readField(form, "quoteId") || null;
    const raw = readField(form, "estimate");
    const estimateCents = raw ? parseCents(raw) : null;
    if (!clientId || !title || title.length > 120) return { error: "Selecciona un cliente y escribe un título de hasta 120 caracteres." };
    if (raw && (estimateCents === null || estimateCents > 2147483647)) return { error: "Revisa el importe estimado. El máximo es 21.474.836,47 €." };
    const valid = quoteId
      ? await db.quote.findFirst({ where: { ...scope, id: quoteId, clientId }, select: { id: true } })
      : await db.client.findFirst({ where: { ...scope, id: clientId }, select: { id: true } });
    if (!valid) return { error: "Revisa el cliente y el presupuesto elegidos." };
    details = { title, clientId, quoteId, estimateCents };
  }

  try {
    if (operation === "create" && details) {
      await db.opportunity.create({ data: { id, ...scope, stage, ...details } });
    } else {
      const result = await db.opportunity.updateMany({
        where: { ...scope, id, version },
        data: { ...details, stage, version: { increment: 1 } },
      });
      if (!result.count) return { error: "La oportunidad ha cambiado o ya no está disponible. Actualiza el tablero." };
    }
  } catch (error) {
    if (isUniqueViolation(error)) return { error: "Ya existe esa oportunidad o su presupuesto está vinculado. Actualiza el tablero." };
    throw error;
  }
  revalidatePath("/clientes/comercial/embudo");
  return { ok: true };
}
