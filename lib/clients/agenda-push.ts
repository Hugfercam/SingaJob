import { sendNotification } from "web-push";
import { IDLE_DAYS } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db";
import { quoteReminders } from "@/lib/quotes/reminders";
import type { Prisma } from "@/lib/generated/prisma/client";
import { isSilent, parsePreferences } from "@/lib/work-orders/notice-preferences";
import { pushConfig, validEndpoint } from "@/lib/work-orders/push";
import { madridDay, nextMadridMidnight } from "./domain";

export async function sendAgendaDigests(now = new Date()) {
  const config = pushConfig();
  const report = { sent: 0, failed: 0, configured: !!config };
  if (!config) return report;
  const db = getPrisma();
  const today = madridDay.format(now);
  const agendaDay = new Date(today);
  const cutoff = nextMadridMidnight(now);
  const office: Prisma.UserWhereInput = {
    active: true, role: { in: ["ADMIN", "MANAGER"] },
    noticePreferences: { path: ["agendaPush"], equals: true },
  };
  const eligible: Prisma.PushSubscriptionWhereInput = {
    OR: [{ agendaDay: null }, { agendaDay: { lt: agendaDay } }],
    session: {
      expiresAt: { gt: now }, lastUsedAt: { gt: new Date(now.getTime() - IDLE_DAYS * 86400000) },
      user: office,
    },
  };
  const devices = await db.pushSubscription.findMany({
    where: eligible,
    select: { id: true, endpoint: true, auth: true, p256dh: true, sessionId: true,
      session: { select: { user: { select: { id: true, companyId: true, noticePreferences: true } } } } },
  });
  for (let i = 0; i < devices.length; i += 6) {
    await Promise.all(devices.slice(i, i + 6).map(async device => {
      const { id, endpoint, auth, p256dh, sessionId } = device;
      const user = device.session.user;
      const prefs = parsePreferences(user.noticePreferences);
      if (!prefs?.agendaPush || isSilent(prefs.quiet, now) || !validEndpoint(endpoint)) return;
      const where = { companyId: user.companyId, ownerId: user.id, nextFollowUpAt: { lt: cutoff } };
      const [due, reminders] = await Promise.all([
        db.client.findMany({ where, select: { nextFollowUpAt: true } }),
        quoteReminders(user.companyId, now, user.id),
      ]);
      if (!due.length && !reminders.length) return;
      const assigned = reminders.length ? {
        companyId: user.companyId, ownerId: user.id,
        quotes: { some: { companyId: user.companyId, id: { in: reminders.map(q => q.id) },
          status: { in: ["SENT" as const, "EXPIRED" as const] }, convertedWorkOrderId: null } },
      } : where;
      const pending = due.filter(c => c.nextFollowUpAt && madridDay.format(c.nextFollowUpAt) === today).length;

      // Reserva atómica por dispositivo. Volver a validar sesión, preferencias y asignación.
      const current = { id, sessionId, endpoint, auth, p256dh };
      const claim = await db.pushSubscription.updateMany({
        where: { ...current, AND: [eligible, { session: { user: {
          id: user.id, companyId: user.companyId, ownedClients: { some: assigned },
          noticePreferences: { equals: user.noticePreferences as Prisma.InputJsonValue },
        } } }] },
        data: { agendaDay },
      });
      if (!claim.count) return;
      try {
        await sendNotification({ endpoint, keys: { auth, p256dh } },
          JSON.stringify({ status: "AGENDA", today: pending, overdue: due.length - pending,
            ...(reminders.length ? { quotes: reminders.length } : {}) }),
          { vapidDetails: config, TTL: 900, timeout: 5000 });
        report.sent++;
      } catch (error) {
        const code = (error as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) {
          await db.pushSubscription.deleteMany({ where: current });
        } else {
          report.failed++;
          await db.pushSubscription.updateMany({ where: { ...current, agendaDay }, data: { agendaDay: null } });
        }
      }
    }));
  }
  return report;
}
