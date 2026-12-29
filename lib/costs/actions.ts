"use server";

import { revalidatePath } from "next/cache";
import { getPrisma, isUniqueViolation } from "@/lib/db";
import { readField } from "@/lib/forms";
import { parseCents } from "@/lib/work-orders/money";
import { madridDay } from "@/lib/clients/domain";
import { costAccess } from "./queries";

const path = "/mas/rentabilidad";
const stale = { error: "El registro ha cambiado. Recarga la página antes de volver a guardar." };

function number(value: string) {
  if (!/^(?:\d+(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+,\d{1,2}|\d{1,3}(?:,\d{3})+\.\d{1,2})$/.test(value)) return null;
  const cents = parseCents(value);
  return cents !== null && cents <= 2147483647 ? cents : null;
}

function calendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1000-01-01") return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export async function saveCost(form: FormData): Promise<{ ok: true; error?: never } | { error: string; ok?: never }> {
  const { scope, actor } = await costAccess();
  const field = (name: string) => readField(form, name);
  const op = field("op");
  const db = getPrisma();
  try {
    if (op === "rate") {
      const userId = field("userId");
      const validFrom = calendarDate(field("validFrom"));
      const cents = number(field("amount"));
      if (!userId || !validFrom || !cents) return { error: "Indica persona, fecha y coste por hora mayor que cero." };
      if (!await db.user.findFirst({ where: { ...scope, id: userId }, select: { id: true } })) {
        return { error: "No se encuentra la persona en tu empresa." };
      }
      const key = { ...scope, userId, validFrom };
      if (field("previous")) {
        const previous = Number(field("previous"));
        if (!Number.isSafeInteger(previous) || previous <= 0 || previous > 2147483647) return stale;
        const result = await db.laborRate.updateMany({ where: { ...key, cents: previous }, data: { cents } });
        if (!result.count) return stale;
      } else {
        await db.laborRate.create({ data: { ...key, cents } });
      }
    } else {
      const projectId = field("projectId");
      if (!projectId || !await db.project.findFirst({
        where: { ...scope, id: projectId, client: scope }, select: { id: true },
      })) return { error: "No se encuentra la obra en tu empresa." };
      const key = { ...scope, projectId };
      if (op === "plan") {
        const labor = number(field("labor")), materials = number(field("materials"));
        const subcontract = number(field("subcontract")), other = number(field("other"));
        if (labor === null || materials === null || subcontract === null || other === null) {
          return { error: "Revisa los cuatro importes. Indica 0 en las categorías sin coste previsto." };
        }
        const data = { labor, materials, subcontract, other };
        const version = Number(field("version"));
        if (!Number.isSafeInteger(version) || version < 0 || version >= 2147483647) return stale;
        if (version === 0) await db.projectCostPlan.create({ data: { ...key, ...data } });
        else {
          const result = await db.projectCostPlan.updateMany({
            where: { ...key, version }, data: { ...data, version: { increment: 1 } },
          });
          if (!result.count) return stale;
        }
      } else {
        const id = field("id");
        if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) return stale;
        if (op === "expense") {
          const kind = field("kind"), description = field("description");
          const cents = number(field("amount")), spentOn = calendarDate(field("spentOn"));
          if (kind !== "MATERIAL" && kind !== "SUBCONTRACT" && kind !== "OTHER") return { error: "Elige un tipo de gasto." };
          if (!cents || !description || description.length > 160 || !spentOn || field("spentOn") > madridDay.format(new Date())) {
            return { error: "Revisa el concepto, la fecha y el importe positivo sin IVA." };
          }
          await db.projectExpense.create({ data: { ...key, id, kind, description, spentOn, cents, createdBy: actor } });
        } else if (op === "void" && field("confirm") === "yes") {
          const result = await db.projectExpense.updateMany({
            where: { ...key, id, voidedAt: null }, data: { voidedAt: new Date(), voidedBy: actor },
          });
          if (!result.count) return stale;
        } else return { error: "Revisa la operación." };
      }
    }
  } catch (error) {
    if (isUniqueViolation(error)) return { error: op === "rate"
      ? "Ya hay una tarifa para esa fecha. Puedes corregirla en el historial."
      : "Este registro ya existe. Actualiza la página para revisarlo." };
    return { error: "No se pudo confirmar el cambio. Recarga antes de repetirlo." };
  }
  revalidatePath(path);
  revalidatePath(path + "/tarifas");
  revalidatePath(path + "/[obraId]", "page");
  return { ok: true };
}
