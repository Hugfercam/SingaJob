import { getPrisma } from "@/lib/db";
import { tenantScope } from "@/lib/domain/tenant";
import { schedulePush } from "./push";
import type { Actor } from "./service";

type Transition = "IN_PROGRESS" | "COMPLETED";

export function canReadNotices(actor: Actor) {
  return actor.role === "MANAGER" || actor.role === "ADMIN";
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
      select: { id: true },
    }),
    db.user.findFirst({ where: { ...scope, id: actor.userId }, select: { name: true } }),
    status === "COMPLETED"
      ? db.attachment.findFirst({ where: { ...scope, workOrderId, kind: "SIGNATURE_CLIENT" }, select: { id: true } })
      : null,
  ]);
  if (!recipients.length) return;

  const inserted = await db.workOrderNotice.createManyAndReturn({
    select: { id: true, recipientId: true },
    data: recipients.map(({ id }) => ({
      ...scope, recipientId: id, workOrderId, status,
      actorName: author?.name ?? "Miembro del equipo",
      unsigned: status === "COMPLETED" && !signature,
      createdAt: confirmed, queuedAt: queuedTime(queuedAt, confirmed),
    })),
    skipDuplicates: true,
  });
  schedulePush(actor.companyId, inserted, status);
}

function inbox(actor: Actor) {
  if (!canReadNotices(actor)) throw new Error("Acceso restringido a oficina.");
  const scope = tenantScope(actor.companyId);
  return { ...scope, recipientId: actor.userId, workOrder: scope };
}

export async function openNotice(actor: Actor, id: number) {
  const row = await getPrisma().workOrderNotice.findFirst({
    where: { ...inbox(actor), id }, select: { workOrderId: true },
  });
  if (row) await markRead(actor, id, false);
  return row?.workOrderId ?? null;
}

export async function listNotices(actor: Actor, before?: number) {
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
  const items = rows.slice(0, limit).map(row => ({
    id: row.id, actor: row.actorName, completed: row.status === "COMPLETED",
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
