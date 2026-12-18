import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { channels } from "./notice-preferences";
import { checksForInbox, type Summary } from "./site-summary";
import { schedulePush } from "./push";
import type { Actor } from "./service";

type Transition = "IN_PROGRESS" | "COMPLETED";

export function canReadNotices(actor: Actor) {
  return actor.role === "MANAGER" || actor.role === "ADMIN" || actor.role === "TECHNICIAN";
}

export function queuedTime(raw: string | null, confirmed: Date) {
  const ms = Number(raw);
  if (!Number.isSafeInteger(ms) || ms <= 0 || ms > confirmed.getTime()) return null;
  return new Date(ms);
}

// Se invoca únicamente después de confirmar el cambio del parte.
export async function publishNotice(
  actor: Actor, workOrderId: string, status: Transition, confirmed: Date, queuedAt: string | null,
) {
  const db = getPrisma();
  const scope = tenantScope(actor.companyId);
  const [recipients, author, signature] = await Promise.all([
    db.user.findMany({
      where: { ...scope, active: true, role: { in: ["ADMIN", "MANAGER"] }, id: { not: actor.userId } },
      select: { id: true, noticePreferences: true },
    }),
    db.user.findFirst({ where: { ...scope, id: actor.userId }, select: { name: true } }),
    status === "COMPLETED"
      ? db.attachment.findFirst({ where: { ...scope, workOrderId, kind: "SIGNATURE_CLIENT" }, select: { id: true } })
      : null,
  ]);
  const targets = recipients.map(user => ({
    id: user.id, ...channels(user.noticePreferences, status, confirmed),
  })).filter(target => target.bell || target.push);
  if (!targets.length) return;

  const inserted = await db.workOrderNotice.createManyAndReturn({
    select: { id: true, recipientId: true },
    data: targets.map(({ id, bell }) => ({
      inBell: bell,
      ...scope, recipientId: id, workOrderId, status,
      actorName: author?.name ?? "Miembro del equipo",
      unsigned: status === "COMPLETED" && !signature,
      createdAt: confirmed, queuedAt: queuedTime(queuedAt, confirmed),
    })),
    skipDuplicates: true,
  });
  const push = new Set(targets.filter(target => target.push).map(target => target.id));
  schedulePush(actor.companyId, inserted.filter(row => push.has(row.recipientId)), status);
}

// La clave cambia con cada reparto. PostgreSQL desvincula el aviso anterior.
export async function publishAssignment(
  companyId: string, workOrderId: string, recipientId: string, assignmentKey: string, actorName: string,
) {
  try {
    const db = getPrisma();
    const scope = tenantScope(companyId);
    const user = await db.user.findFirst({
      where: { ...scope, id: recipientId, active: true, role: "TECHNICIAN" },
      select: { noticePreferences: true },
    });
    if (!user) return;
    const { bell, push } = channels(user.noticePreferences, "ASSIGNED", new Date());
    if (!bell && !push) return;
    const inserted = await db.workOrderNotice.createManyAndReturn({
      data: [{ ...scope, recipientId, workOrderId, actorName, assignmentKey, inBell: bell, status: null }],
      select: { id: true, recipientId: true }, skipDuplicates: true,
    });
    if (push) schedulePush(companyId, inserted, "ASSIGNED");
  } catch {
    console.warn("No se pudo publicar el aviso de asignación.");
  }
}

function inbox(actor: Actor, includePushOnly = false) {
  if (!canReadNotices(actor)) throw new Error("Acceso restringido.");
  const scope = tenantScope(actor.companyId);
  const technician = actor.role === "TECHNICIAN";
  return {
    ...scope, recipientId: actor.userId,
    ...(!includePushOnly && { inBell: true }),
    ...(technician ? { status: null, assignmentKey: { not: null } } : { status: { not: null } }),
    workOrder: { ...scope, ...(technician && { assignedToId: actor.userId }) },
  };
}

export async function openNotice(actor: Actor, id: number) {
  const row = await getPrisma().workOrderNotice.findFirst({
    where: { ...inbox(actor, true), id }, select: { workOrderId: true },
  });
  if (row) await markRead(actor, id, false);
  return row?.workOrderId ?? null;
}

export async function listNotices(actor: Actor, before?: number, detail = false) {
  const where = inbox(actor);
  const db = getPrisma();
  const limit = 20;
  const [rows, unread] = await Promise.all([
    db.workOrderNotice.findMany({
      where: { ...where, ...(before ? { id: { lt: before } } : {}) },
      orderBy: { id: "desc" },
      take: limit + 1,
      select: {
        id: true, actorName: true, status: true, unsigned: true, workOrderId: true,
        createdAt: true, queuedAt: true, readAt: true, workOrder: { select: { title: true } },
      },
    }),
    db.workOrderNotice.count({ where: { ...where, readAt: null } }),
  ]);
  const page = rows.slice(0, limit);
  let checks = new Map<string, Summary>();
  if (detail) {
    try {
      checks = await checksForInbox(actor, page);
    } catch {
      // Mantener la bandeja sin resultados si no se puede auditar su consulta.
      console.warn("No se pudieron consultar las comprobaciones.");
    }
  }
  const items = page.map(row => ({
    check: checks.get(row.workOrderId + (row.status === "COMPLETED" ? ":END" : ":START")),
    id: row.id, actor: row.actorName, assigned: row.status === null, completed: row.status === "COMPLETED",
    unsigned: row.unsigned, workOrderId: row.workOrderId, title: row.workOrder.title,
    confirmed: row.createdAt.toISOString(), queued: row.queuedAt?.toISOString() ?? null,
    read: !!row.readAt,
  }));
  return { items, unread, more: rows.length > limit };
}

export type Inbox = Awaited<ReturnType<typeof listNotices>>;

export async function markRead(actor: Actor, id: number, through: boolean) {
  // El límite impide marcar avisos que lleguen después de abrir la bandeja.
  return getPrisma().workOrderNotice.updateMany({
    where: { ...inbox(actor), id: through ? { lte: id } : id, readAt: null },
    data: { readAt: new Date() },
  });
}
