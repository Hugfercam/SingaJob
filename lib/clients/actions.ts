"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/db";
import { isValidEmail, normalizeEmail } from "@/lib/domain/email";
import { isProjectStatus } from "@/lib/domain/projects";
import { tenantScope } from "@/lib/domain/tenant";
import { readField } from "@/lib/forms";
import { Role, type ClientStatus, type ClientType } from "@/lib/generated/prisma/client";

import { followUpDate, nextMadridMidnight, isClientStatus, isClientType, isNoteKind, parseTags } from "./domain";

const MAX_NAME_LENGTH = 120;
const MAX_PHONE_LENGTH = 40;
const MAX_ADDRESS_LENGTH = 200;
const MAX_NIF_LENGTH = 20;
const MAX_SOURCE_LENGTH = 60;
const MAX_CONTACT_LENGTH = 120;
const MAX_NOTE_LENGTH = 2000;

export type ClientFormValues = {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  status: ClientStatus;
  type: ClientType;
  nif: string;
  source: string;
  tags: string;
  contactName: string;
  contactRole: string;
  contactPhone: string;
  ownerId: string;
  nextFollowUpAt: string;
};

export type ClientFormState =
  | { error: string; values?: ClientFormValues }
  | null;

export type ProjectFormState =
  | { error: string; values?: { name: string; address: string } }
  | null;

export type NoteFormState = { error: string } | { ok: true } | null;

function readOptional(formData: FormData, key: string): string | null {
  const value = readField(formData, key);

  return value.length > 0 ? value : null;
}

type ClientValidation =
  | {
      ok: true;
      values: ClientFormValues;
      data: {
        name: string;
        phone: string | null;
        email: string | null;
        address: string | null;
        notes: string | null;
        status: ClientStatus;
        type: ClientType;
        nif: string | null;
        source: string | null;
        tags: string[];
        contactName: string | null;
        contactRole: string | null;
        contactPhone: string | null;
        ownerId: string | null;
        nextFollowUpAt: Date | null;
        followUpKind: "CALL" | "VISIT" | null;
      };
    }
  | { ok: false; error: string; values: ClientFormValues };

/** Validación compartida por alta y edición de cliente. */
function validateClient(formData: FormData): ClientValidation {
  const name = readField(formData, "name");
  const phone = readOptional(formData, "phone");
  const email = normalizeEmail(readField(formData, "email"));
  const address = readOptional(formData, "address");
  const notes = readOptional(formData, "notes");

  const rawStatus = readField(formData, "status") || "POTENTIAL";
  const rawType = readField(formData, "type") || "PARTICULAR";
  const status: ClientStatus = isClientStatus(rawStatus) ? rawStatus : "POTENTIAL";
  const type: ClientType = isClientType(rawType) ? rawType : "PARTICULAR";

  const nif = readOptional(formData, "nif");
  const source = readOptional(formData, "source");
  const tagsInput = readField(formData, "tags");
  const contactName = readOptional(formData, "contactName");
  const contactRole = readOptional(formData, "contactRole");
  const contactPhone = readOptional(formData, "contactPhone");
  const ownerId = readOptional(formData, "ownerId");
  const followUpRaw = readField(formData, "nextFollowUpAt");

  const values: ClientFormValues = {
    name,
    phone: phone ?? "",
    email,
    address: address ?? "",
    notes: notes ?? "",
    status,
    type,
    nif: nif ?? "",
    source: source ?? "",
    tags: tagsInput,
    contactName: contactName ?? "",
    contactRole: contactRole ?? "",
    contactPhone: contactPhone ?? "",
    ownerId: ownerId ?? "",
    nextFollowUpAt: followUpRaw,
  };

  if (!name) {
    return { ok: false, error: "Escribe el nombre del cliente.", values };
  }

  if (name.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: `El nombre no puede pasar de ${MAX_NAME_LENGTH} caracteres.`,
      values,
    };
  }

  if (phone && phone.length > MAX_PHONE_LENGTH) {
    return { ok: false, error: "Ese teléfono es demasiado largo.", values };
  }

  if (email && !isValidEmail(email)) {
    return { ok: false, error: "Ese email no parece válido.", values };
  }

  if (address && address.length > MAX_ADDRESS_LENGTH) {
    return { ok: false, error: "Esa dirección es demasiado larga.", values };
  }

  if (nif && nif.length > MAX_NIF_LENGTH) {
    return { ok: false, error: "Ese NIF es demasiado largo.", values };
  }

  if (source && source.length > MAX_SOURCE_LENGTH) {
    return { ok: false, error: "El origen es demasiado largo.", values };
  }

  for (const [label, value] of [
    ["nombre del contacto", contactName],
    ["cargo del contacto", contactRole],
  ] as const) {
    if (value && value.length > MAX_CONTACT_LENGTH) {
      return { ok: false, error: `El ${label} es demasiado largo.`, values };
    }
  }

  // La fecha llega como `YYYY-MM-DD` del campo de fecha.
  let nextFollowUpAt: Date | null = null;

  if (followUpRaw) {
    const parsed = followUpDate(followUpRaw);

    if (!parsed) {
      return { ok: false, error: "Esa fecha de seguimiento no es válida.", values };
    }

    nextFollowUpAt = parsed;
  }

  const kind = readField(formData, "followUpKind");
  if (kind !== "" && kind !== "CALL" && kind !== "VISIT") {
    return { ok: false, error: "Revisa el tipo de seguimiento.", values };
  }

  return {
    ok: true,
    values,
    data: {
      name,
      phone,
      email: email.length > 0 ? email : null,
      address,
      notes,
      status,
      type,
      nif,
      source,
      tags: parseTags(tagsInput),
      contactName,
      contactRole,
      contactPhone,
      ownerId,
      nextFollowUpAt,
      followUpKind: nextFollowUpAt && kind ? kind : null,
    },
  };
}

/** Comprueba que el responsable elegido es de la empresa. */
async function isCompanyUser(companyId: string, userId: string): Promise<boolean> {
  const user = await getPrisma().user.findFirst({
    where: { id: userId, ...tenantScope(companyId) },
    select: { id: true },
  });

  return Boolean(user);
}

export async function createClient(
  _previousState: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);
  const validation = validateClient(formData);

  if (!validation.ok) {
    return { error: validation.error, values: validation.values };
  }

  if (validation.data.ownerId && !(await isCompanyUser(auth.company.id, validation.data.ownerId))) {
    return {
      error: "Ese responsable no es de tu empresa.",
      values: validation.values,
    };
  }

  const client = await getPrisma().client.create({
    data: { companyId: auth.company.id, ...validation.data },
    select: { id: true },
  });

  revalidatePath("/clientes");
  revalidatePath("/clientes/comercial/agenda");
  redirect(`/clientes/${client.id}`);
}

export async function updateClient(
  _previousState: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);
  const clientId = readField(formData, "clientId");

  if (!clientId) {
    return { error: "Falta el cliente que quieres editar." };
  }

  const validation = validateClient(formData);

  if (!validation.ok) {
    return { error: validation.error, values: validation.values };
  }

  if (validation.data.ownerId && !(await isCompanyUser(auth.company.id, validation.data.ownerId))) {
    return {
      error: "Ese responsable no es de tu empresa.",
      values: validation.values,
    };
  }

  const updated = await getPrisma().client.updateMany({
    where: { id: clientId, ...tenantScope(auth.company.id) },
    data: validation.data,
  });

  if (updated.count === 0) {
    return { error: "Ese cliente no existe en tu empresa." };
  }

  revalidatePath("/clientes");
  revalidatePath("/clientes/comercial/agenda");
  revalidatePath("/clientes/comercial");
  revalidatePath(`/clientes/${clientId}`);
  redirect(`/clientes/${clientId}`);
}

/**
 * Registra actividad en la ficha del cliente.
 *
 * Además de guardar la nota, actualiza `lastContactAt` si es contacto real
 * (llamada, visita, correo o WhatsApp) y limpia el seguimiento si se ha hecho.
 */
export async function addClientNote(
  _previousState: NoteFormState,
  formData: FormData,
): Promise<NoteFormState> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const clientId = readField(formData, "clientId");
  const rawKind = readField(formData, "kind") || "NOTE";
  const kind = isNoteKind(rawKind) ? rawKind : "NOTE";
  const body = readField(formData, "body").trim();

  if (!clientId) {
    return { error: "Falta el cliente." };
  }

  if (body.length === 0) {
    return { error: "Escribe qué ha pasado." };
  }

  if (body.length > MAX_NOTE_LENGTH) {
    return { error: `La nota no puede pasar de ${MAX_NOTE_LENGTH} caracteres.` };
  }

  const prisma = getPrisma();

  const client = await prisma.client.findFirst({
    where: { id: clientId, ...tenantScope(auth.company.id) },
    select: { id: true },
  });

  if (!client) {
    return { error: "Ese cliente no existe en tu empresa." };
  }

  const now = new Date();

  await prisma.$transaction([
    prisma.clientNote.create({
      data: {
        companyId: auth.company.id,
        clientId: client.id,
        kind,
        body,
        authorId: auth.user.id,
        occurredAt: now,
      },
    }),
    // Una nota suelta no cuenta como contacto: hablar con el cliente sí.
    ...(kind === "NOTE"
      ? []
      : [
          prisma.client.update({
            where: { id: client.id, ...tenantScope(auth.company.id) },
            data: { lastContactAt: now },
          }),
          // Un contacto no cancela citas futuras ni una visita pendiente por una llamada.
          prisma.client.updateMany({
            where: {
              id: client.id, ...tenantScope(auth.company.id),
              nextFollowUpAt: { lt: nextMadridMidnight(now) },
              OR: [{ followUpKind: null }, { followUpKind: kind }],
            },
            data: { nextFollowUpAt: null, followUpKind: null },
          }),
        ]),
  ]);

  revalidatePath(`/clientes/${clientId}`);
  revalidatePath("/clientes");
  revalidatePath("/clientes/comercial/agenda");
  revalidatePath("/clientes/comercial");

  return { ok: true };
}

/** Cambio rápido de estado desde la ficha. */
export async function setClientStatus(formData: FormData): Promise<void> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const clientId = readField(formData, "clientId");
  const status = readField(formData, "status");

  if (!clientId || !isClientStatus(status)) {
    return;
  }

  const updated = await getPrisma().client.updateMany({
    where: { id: clientId, ...tenantScope(auth.company.id) },
    data: { status },
  });

  if (updated.count === 0) {
    return;
  }

  revalidatePath(`/clientes/${clientId}`);
  revalidatePath("/clientes");
}

export async function createProject(
  _previousState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const clientId = readField(formData, "clientId");
  const name = readField(formData, "name");
  const address = readOptional(formData, "address");
  const values = { name, address: address ?? "" };

  if (!clientId) {
    return { error: "Falta el cliente de la obra.", values };
  }

  if (!name) {
    return { error: "Escribe el nombre de la obra.", values };
  }

  if (name.length > MAX_NAME_LENGTH) {
    return {
      error: `El nombre no puede pasar de ${MAX_NAME_LENGTH} caracteres.`,
      values,
    };
  }

  const prisma = getPrisma();

  const client = await prisma.client.findFirst({
    where: { id: clientId, ...tenantScope(auth.company.id) },
    select: { id: true },
  });

  if (!client) {
    return { error: "Ese cliente no existe en tu empresa.", values };
  }

  await prisma.project.create({
    data: {
      companyId: auth.company.id,
      clientId: client.id,
      name,
      address,
    },
  });

  revalidatePath(`/clientes/${clientId}`);
  redirect(`/clientes/${clientId}`);
}

export async function updateProjectStatus(formData: FormData): Promise<void> {
  const auth = await requireRole(Role.ADMIN, Role.MANAGER);

  const projectId = readField(formData, "projectId");
  const status = readField(formData, "status");

  if (!projectId || !isProjectStatus(status)) {
    return;
  }

  const prisma = getPrisma();

  const project = await prisma.project.findFirst({
    where: { id: projectId, ...tenantScope(auth.company.id) },
    select: { clientId: true },
  });

  if (!project) {
    return;
  }

  await prisma.project.update({
    where: { id: projectId },
    data: { status },
  });

  revalidatePath(`/clientes/${project.clientId}`);
  revalidatePath(`/clientes/${project.clientId}/obras/${projectId}`);
}
