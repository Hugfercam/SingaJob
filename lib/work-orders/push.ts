import { createECDH } from "node:crypto";
import { after } from "next/server";
import { sendNotification } from "web-push";
import { getPrisma } from "@/lib/db";
import type { NoticeEvent } from "./notice-preferences";
import { IDLE_DAYS } from "@/lib/auth/session";

export function pushConfig() {
  const { WEB_PUSH_PUBLIC_KEY: publicKey, WEB_PUSH_PRIVATE_KEY: privateKey, WEB_PUSH_SUBJECT: subject } = process.env;
  if (!publicKey || !privateKey || !subject || !/^(mailto:[^\s@]+@[^\s@]+|https:\/\/[^\s]+)$/.test(subject)) return null;
  try {
    const pair = createECDH("prime256v1");
    pair.setPrivateKey(Buffer.from(privateKey, "base64url"));
    if (pair.getPublicKey().toString("base64url") !== publicKey) return null;
    return { publicKey, privateKey, subject };
  } catch {
    return null;
  }
}

// El destino procede del navegador. Nunca permitir peticiones a servidores arbitrarios.
export function validEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048 || !value.startsWith("https://")) return false;
  try {
    const url = new URL(value);
    return url.href === value && !url.port && !url.username && !url.password && !url.hash &&
      url.pathname.length > 1 && (
        ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"].includes(url.hostname)
        || url.hostname.endsWith(".notify.windows.com") || url.hostname.endsWith(".push.apple.com")
      );
  } catch {
    return false;
  }
}

type Notice = { id: number; recipientId: string };

export function schedulePush(companyId: string, notices: Notice[], status: NoticeEvent) {
  const config = pushConfig();
  if (!config || !notices.length) return;
  after(async () => {
    try {
      const byUser = new Map(notices.map(n => [n.recipientId, n.id]));
      const assignment = status === "ASSIGNED";
      const devices = await getPrisma().pushSubscription.findMany({
        where: { session: {
          expiresAt: { gt: new Date() },
          lastUsedAt: { gt: new Date(Date.now() - IDLE_DAYS * 86400000) },
          user: {
            companyId, id: { in: [...byUser.keys()] }, active: true,
            ...(assignment ? {
              role: "TECHNICIAN" as const,
              notices: { some: { companyId, id: { in: [...byUser.values()] }, assignmentKey: { not: null } } },
            } : { role: { in: ["ADMIN" as const, "MANAGER" as const] } }),
          },
        } },
        include: { session: { select: { userId: true } } },
      });
      for (let i = 0; i < devices.length; i += 6) {
        await Promise.all(devices.slice(i, i + 6).map(async ({ id, endpoint, p256dh, auth, session }) => {
          const notice = byUser.get(session.userId);
          if (!notice || !validEndpoint(endpoint)) return;
          try {
            await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify({ notice, status }), {
              vapidDetails: config, TTL: 900, timeout: 5000,
            });
          } catch (error) {
            const status = (error as { statusCode?: number })?.statusCode;
            if (status === 404 || status === 410) {
              await getPrisma().pushSubscription.deleteMany({ where: { id, endpoint } });
            } else {
              console.warn("No se pudo entregar un aviso push.");
            }
          }
        }));
      }
    } catch {
      console.warn("No se pudo completar el envío de avisos push.");
    }
  });
}
