"use server";

import { closingCopy, closingSelect, limits } from "@/lib/company/commercial";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/guards";
import { getPrisma, isUniqueViolation } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { readField } from "@/lib/forms";
import { Role, type LineKind } from "@/lib/generated/prisma/client";
import { parseCents, parseQuantity } from "@/lib/work-orders/money";

import { isQuoteEditable, isQuoteStatus } from "./domain";
import { nextQuoteNumber } from "./queries";

const MAX_TITLE = 140;
const MAX_DESCRIPTION = 160;

export type QuoteFormState = { error: string } | null;
export type QuoteLineState = { error: string } | null;

/** Crea un presupuesto en borrador y abre su ficha. */
export async function createQuote(
  _previousState: QuoteFormState,
  formData: FormData,
): Promise<QuoteFormState> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const clientId = readField(formData, "clientId");
  const projectId = readField(formData, "projectId");
  const title = readField(formData, "title");
  const terms = readField(formData, "terms").replace(/\r\n?/g, "\n");
  if (terms.length > limits.terms) return { error: "Las condiciones no pueden superar 1500 caracteres." };
  const validUntilRaw = readField(formData, "validUntil");
  const taxRateRaw = readField(formData, "taxRate") || "21";

  if (!clientId) {
    return { error: "Elige un cliente." };
  }

  if (!title) {
    return { error: "Ponle un título al presupuesto." };
  }

  if (title.length > MAX_TITLE) {
    return { error: `El título no puede pasar de ${MAX_TITLE} caracteres.` };
  }

  const taxRate = Number(taxRateRaw);

  if (!Number.isInteger(taxRate) || taxRate < 0 || taxRate > 100) {
    return { error: "El IVA debe ser un número entre 0 y 100." };
  }

  let validUntil: Date | null = null;

  if (validUntilRaw) {
    const parsed = new Date(`${validUntilRaw}T23:59:59`);

    const calendar = new Date(validUntilRaw + "T00:00:00Z");
    if (Number.isNaN(parsed.getTime()) || Number.isNaN(calendar.getTime()) ||
        calendar.toISOString().slice(0, 10) !== validUntilRaw) {
      return { error: "Esa fecha de validez no es válida." };
    }

    validUntil = parsed;
  }

  const prisma = getPrisma();

  const client = await prisma.client.findFirst({
    where: { id: clientId, ...tenantScope(auth.company.id) },
    select: { id: true, company: { select: { commercial: { select: closingSelect } } } },
  });

  if (!client) {
    return { error: "Ese cliente no existe en tu empresa." };
  }

  if (projectId) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, clientId: client.id, ...tenantScope(auth.company.id) },
      select: { id: true },
    });

    if (!project) {
      return { error: "Esa obra no pertenece a ese cliente." };
    }
  }

  // El correlativo se puede cruzar si dos personas crean a la vez: se reintenta.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const number = await nextQuoteNumber(auth.company.id);

    let created;
    try {
      created = await prisma.quote.create({
        data: {
          ...closingCopy(client.company?.commercial),
          companyId: auth.company.id,
          clientId: client.id,
          projectId: projectId || null,
          number,
          title,
          validUntil,
          terms: terms || null,
          taxRate,
          createdById: auth.user.id,
        },
        select: { id: true },
      });
    } catch (error) {
      if (!isUniqueViolation(error)) {
        console.error("Presupuesto: no se pudo crear", error);

        return { error: "No se pudo crear el presupuesto. Inténtalo de nuevo." };
      }
      continue;
    }
    revalidatePath("/presupuestos");
    redirect(`/presupuestos/${created.id}`);
  }

  return { error: "No se pudo asignar número al presupuesto. Prueba otra vez." };
}

/** Añade una línea. Solo si el presupuesto sigue abierto a cambios. */
export async function addQuoteLine(
  _previousState: QuoteLineState,
  formData: FormData,
): Promise<QuoteLineState> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const quoteId = readField(formData, "quoteId");
  const kind: LineKind = readField(formData, "kind") === "LABOR" ? "LABOR" : "MATERIAL";
  const description = readField(formData, "description").trim();
  const quantity = readField(formData, "quantity");
  const unitPrice = readField(formData, "unitPrice");

  if (!quoteId) {
    return { error: "Falta el presupuesto." };
  }

  if (description.length === 0) {
    return { error: "Escribe qué incluye la línea." };
  }

  if (description.length > MAX_DESCRIPTION) {
    return { error: `Máximo ${MAX_DESCRIPTION} caracteres.` };
  }

  const parsedQuantity = parseQuantity(quantity);

  if (parsedQuantity === null) {
    return { error: "La cantidad no es válida." };
  }

  const unitPriceCents = parseCents(unitPrice);

  if (unitPriceCents === null) {
    return { error: "El precio no es válido. Ejemplo: 12,50" };
  }

  const prisma = getPrisma();

  const quote = await prisma.quote.findFirst({
    where: { id: quoteId, ...tenantScope(auth.company.id) },
    select: { id: true, status: true },
  });

  if (!quote) {
    return { error: "Ese presupuesto no existe." };
  }

  if (!isQuoteEditable(quote.status)) {
    return { error: "Este presupuesto ya está cerrado y no se puede editar." };
  }

  await prisma.quoteLine.create({
    data: {
      quoteId: quote.id,
      kind,
      description,
      quantity: parsedQuantity,
      unitPriceCents,
    },
  });

  revalidatePath(`/presupuestos/${quote.id}`);

  return null;
}

export async function removeQuoteLine(formData: FormData): Promise<void> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const quoteId = readField(formData, "quoteId");
  const lineId = readField(formData, "lineId");

  if (!quoteId || !lineId) {
    return;
  }

  const prisma = getPrisma();

  const quote = await prisma.quote.findFirst({
    where: { id: quoteId, ...tenantScope(auth.company.id) },
    select: { id: true, status: true },
  });

  if (!quote || !isQuoteEditable(quote.status)) {
    return;
  }

  await prisma.quoteLine.deleteMany({ where: { id: lineId, quoteId: quote.id } });

  revalidatePath(`/presupuestos/${quote.id}`);
}

/** Cambia el estado y guarda cuándo se envió o se decidió. */
export async function setQuoteStatus(formData: FormData): Promise<void> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const quoteId = readField(formData, "quoteId");
  const rawStatus = readField(formData, "status");

  if (!quoteId || !isQuoteStatus(rawStatus)) {
    return;
  }

  const prisma = getPrisma();

  const quote = await prisma.quote.findFirst({
    where: { id: quoteId, ...tenantScope(auth.company.id) },
    select: { id: true },
  });

  if (!quote) {
    return;
  }

  const now = new Date();
  const status = rawStatus;

  await prisma.quote.update({
    where: { id: quote.id },
    data: {
      status,
      ...(status === "SENT" ? { sentAt: now } : {}),
      ...(status === "ACCEPTED" || status === "REJECTED"
        ? { decidedAt: now }
        : {}),
    },
  });

  revalidatePath(`/presupuestos/${quote.id}`);
  revalidatePath("/presupuestos");
}

/**
 * Convierte un presupuesto aceptado en parte de trabajo.
 *
 * Copia las líneas para que el parte nazca con los importes acordados: así el
 * albarán y el presupuesto cuadran.
 */
export async function convertQuoteToWorkOrder(formData: FormData): Promise<void> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const quoteId = readField(formData, "quoteId");

  if (!quoteId) {
    return;
  }

  const prisma = getPrisma();

  const quote = await prisma.quote.findFirst({
    where: { id: quoteId, ...tenantScope(auth.company.id) },
    select: {
      id: true,
      clientId: true,
      projectId: true,
      title: true,
      status: true,
      convertedWorkOrderId: true,
      company: { select: { commercial: { select: closingSelect } } },
      lines: {
        select: {
          kind: true,
          description: true,
          quantity: true,
          unitPriceCents: true,
        },
      },
    },
  });

  if (!quote) {
    return;
  }

  // Si ya se convirtió, se abre el parte existente en vez de duplicarlo.
  if (quote.convertedWorkOrderId) {
    redirect(`/partes/${quote.convertedWorkOrderId}`);
  }

  if (quote.status !== "ACCEPTED") {
    return;
  }

  const workOrder = await prisma.workOrder.create({
    data: {
      companyId: auth.company.id,
      ...closingCopy(quote.company?.commercial),
      clientId: quote.clientId,
      projectId: quote.projectId,
      title: quote.title,
      status: "PENDING",
      createdById: auth.user.id,
      lines: {
        create: quote.lines.map((line) => ({
          companyId: auth.company.id,
          kind: line.kind,
          description: line.description,
          quantity: line.quantity,
          unitPriceCents: line.unitPriceCents,
          createdById: auth.user.id,
        })),
      },
    },
    select: { id: true },
  });

  await prisma.quote.update({
    where: { id: quote.id },
    data: { convertedWorkOrderId: workOrder.id },
  });

  revalidatePath("/presupuestos");
  redirect(`/partes/${workOrder.id}`);
}
