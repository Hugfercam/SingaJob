import { getPrisma } from "@/lib/db";
import { normalizeSearchTerm } from "@/lib/domain/search";
import { tenantScope } from "@/lib/domain/tenant";
import type {
  ClientNoteKind,
  ClientStatus,
  ClientType,
  ProjectStatus,
  WorkOrderStatus,
} from "@/lib/generated/prisma/client";
import { lineTotalCents } from "@/lib/work-orders/money";
import type { Deal } from "./pipeline";

export type ClientListItem = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  status: ClientStatus;
  type: ClientType;
  tags: string[];
  lastContactAt: Date | null;
  nextFollowUpAt: Date | null;
  projectCount: number;
  workOrderCount: number;
};

/**
 * Cartera de clientes con búsqueda y filtro por estado.
 *
 * Se ordena por nombre; el orden por actividad se hace en la pantalla con los
 * datos ya cargados, porque la cartera de una empresa de este tamaño es pequeña.
 */
export async function listClients(
  companyId: string,
  options: { term?: string; status?: ClientStatus } = {},
): Promise<ClientListItem[]> {
  const query = normalizeSearchTerm(options.term ?? "");

  const clients = await getPrisma().client.findMany({
    where: {
      ...tenantScope(companyId),
      ...(options.status ? { status: options.status } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" as const } },
              { phone: { contains: query } },
              { email: { contains: query, mode: "insensitive" as const } },
              { address: { contains: query, mode: "insensitive" as const } },
              { contactName: { contains: query, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
    take: 200,
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      address: true,
      status: true,
      type: true,
      tags: true,
      lastContactAt: true,
      nextFollowUpAt: true,
      _count: { select: { projects: true, workOrders: true } },
    },
  });

  return clients.map(({ _count, ...client }) => ({
    ...client,
    projectCount: _count.projects,
    workOrderCount: _count.workOrders,
  }));
}

export function getClientForEdit(companyId: string, id: string) {
  return getPrisma().client.findFirst({ where: { ...tenantScope(companyId), id } });
}

export function listClientOptions(companyId: string) {
  return getPrisma().client.findMany({
    where: tenantScope(companyId),
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export type ClientProject = {
  id: string;
  name: string;
  address: string | null;
  status: ProjectStatus;
  createdAt: Date;
};

export type ClientWorkOrder = {
  id: string;
  title: string;
  status: WorkOrderStatus;
  completedAt: Date | null;
  totalCents: number;
};

export type ClientNoteRow = {
  quoteId?: string | null;
  id: string;
  kind: ClientNoteKind;
  body: string;
  occurredAt: Date;
  authorName: string | null;
};

export type ClientDetail = {
  opportunities: (Deal & { createdAt: Date; updatedAt: Date })[];
  id: string;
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
  ownerName: string | null;
  followUpKind: string | null;
  lastContactAt: Date | null;
  nextFollowUpAt: Date | null;
  createdAt: Date;
  projects: ClientProject[];
  workOrders: ClientWorkOrder[];
  notesLog: ClientNoteRow[];
  totals: {
    projects: number;
    workOrders: number;
    completed: number;
    revenueCents: number;
  };
};

/**
 * Ficha completa del cliente: datos de gestión, obras, partes con su importe,
 * actividad y totales.
 */
export async function getClientDetail(
  companyId: string,
  clientId: string,
): Promise<ClientDetail | null> {
  const prisma = getPrisma();

  const client = await prisma.client.findFirst({
    where: { id: clientId, ...tenantScope(companyId) },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      address: true,
      notes: true,
      status: true,
      type: true,
      nif: true,
      source: true,
      tags: true,
      contactName: true,
      contactRole: true,
      contactPhone: true,
      ownerId: true,
      followUpKind: true,
      owner: { select: { name: true } },
      lastContactAt: true,
      nextFollowUpAt: true,
      createdAt: true,
      opportunities: {
        where: { ...tenantScope(companyId), clientId },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: {
          id: true, clientId: true, quoteId: true, title: true, stage: true,
          estimateCents: true, version: true, createdAt: true, updatedAt: true,
        },
      },
      projects: {
        where: tenantScope(companyId),
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          address: true,
          status: true,
          createdAt: true,
        },
      },
      workOrders: {
        orderBy: { createdAt: "desc" },
        where: tenantScope(companyId),
        select: {
          id: true,
          title: true,
          status: true,
          completedAt: true,
          lines: { where: tenantScope(companyId), select: { quantity: true, unitPriceCents: true } },
        },
      },
      notesLog: {
        orderBy: { occurredAt: "desc" },
        where: tenantScope(companyId),
        select: {
          id: true,
          kind: true,
          body: true,
          occurredAt: true,
          authorId: true,
          quoteId: true,
        },
      },
    },
  });

  if (!client) {
    return null;
  }

  const authorIds = [
    ...new Set(
      client.notesLog
        .map((note) => note.authorId)
        .filter((id): id is string => typeof id === "string"),
    ),
  ];

  const authors =
    authorIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: authorIds }, ...tenantScope(companyId) },
          select: { id: true, name: true },
        })
      : [];

  const authorNameById = new Map(authors.map((author) => [author.id, author.name]));

  const workOrders: ClientWorkOrder[] = client.workOrders.map((workOrder) => ({
    id: workOrder.id,
    title: workOrder.title,
    status: workOrder.status,
    completedAt: workOrder.completedAt,
    totalCents: workOrder.lines.reduce(
      (sum, line) => sum + lineTotalCents(line.quantity, line.unitPriceCents),
      0,
    ),
  }));

  const revenueCents = workOrders
    .filter((workOrder) => workOrder.status === "COMPLETED")
    .reduce((sum, workOrder) => sum + workOrder.totalCents, 0);

  return {
    ...client,
    ownerName: client.owner?.name ?? null,
    workOrders,
    notesLog: client.notesLog.map((note) => ({
      id: note.id,
      kind: note.kind,
      body: note.body,
      quoteId: note.quoteId,
      occurredAt: note.occurredAt,
      authorName: note.authorId ? (authorNameById.get(note.authorId) ?? null) : null,
    })),
    totals: {
      projects: client.projects.length,
      workOrders: workOrders.length,
      completed: workOrders.filter((workOrder) => workOrder.status === "COMPLETED")
        .length,
      revenueCents,
    },
  };
}

/** Usuarios de la empresa para asignar un responsable. */
export async function listOwnerOptions(companyId: string) {
  return getPrisma().user.findMany({
    where: { ...tenantScope(companyId), active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, role: true },
  });
}

/** Recuento de clientes por estado, para los filtros de la lista. */
export async function countClientsByStatus(
  companyId: string,
): Promise<Record<ClientStatus, number>> {
  const groups = await getPrisma().client.groupBy({
    by: ["status"],
    where: tenantScope(companyId),
    _count: { _all: true },
  });

  const counts: Record<ClientStatus, number> = {
    POTENTIAL: 0,
    ACTIVE: 0,
    INACTIVE: 0,
    LOST: 0,
  };

  for (const group of groups) {
    counts[group.status] = group._count._all;
  }

  return counts;
}

/** Recuento de clientes y obras para la cabecera y el panel. */
export async function countClientsAndProjects(companyId: string) {
  const scope = tenantScope(companyId);

  const [clients, projects] = await Promise.all([
    getPrisma().client.count({ where: scope }),
    getPrisma().project.count({ where: scope }),
  ]);

  return { clients, projects };
}

export type ProjectOption = {
  id: string;
  name: string;
  clientId: string;
};

/** Obras de la empresa, para elegir al crear un parte. */
export async function listProjectOptions(
  companyId: string,
): Promise<ProjectOption[]> {
  return getPrisma().project.findMany({
    where: tenantScope(companyId),
    orderBy: { name: "asc" },
    select: { id: true, name: true, clientId: true },
  });
}
