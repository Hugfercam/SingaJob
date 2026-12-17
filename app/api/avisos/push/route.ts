import { ECDH } from "node:crypto";
import { apiError } from "@/lib/api/auth";
import { readSession } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db";
import { matchesSender } from "@/lib/offline/owner";
import { canReadNotices, openNotice } from "@/lib/work-orders/notices";
import { pushConfig, validEndpoint } from "@/lib/work-orders/push";

function validKeys(p256dh: unknown, auth: unknown) {
  if (typeof p256dh !== "string" || typeof auth !== "string" ||
      !/^[\w-]{87}$/.test(p256dh) || !/^[\w-]{22}$/.test(auth)) return false;
  try {
    return ECDH.convertKey(Buffer.from(p256dh, "base64url"), "prime256v1").toString("base64url") === p256dh;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return apiError(403, "Abre tu sesión de oficina.");
  const { sessionId, user } = session;
  const actor = { userId: user.id, companyId: user.companyId, role: user.role };
  if (!request.headers.has("X-SignaJob-Owner") || !matchesSender(request, actor) || !canReadNotices(actor)) {
    return apiError(403, "Abre tu sesión de oficina.");
  }
  const body = await request.json().catch(() => null);
  const config = pushConfig();
  const reply = (active: boolean) => Response.json({ active, publicKey: config?.publicKey ?? null },
    { headers: { "Cache-Control": "private, no-store" } });
  try {
    if (body?.action === "open" && Number.isInteger(body.id) && body.id > 0 && body.id <= 2147483647) {
      return Response.json({ workOrderId: await openNotice(actor, body.id) },
        { headers: { "Cache-Control": "private, no-store" } });
    }
    if (body?.action === "status") {
      if (!body.endpoint) return reply(false);
      const current = await getPrisma().pushSubscription.findUnique({
        where: { sessionId }, select: { endpoint: true },
      });
      return reply(current?.endpoint === body.endpoint);
    }
    if (body?.action === "disable") {
      await getPrisma().pushSubscription.deleteMany({ where: { sessionId } });
      return reply(false);
    }
    const { endpoint, keys } = body?.subscription ?? {};
    if (body?.action !== "enable" || !validEndpoint(endpoint) || !validKeys(keys?.p256dh, keys?.auth)) {
      return apiError(400, "Suscripción no válida.");
    }
    if (!config || config.publicKey !== body.publicKey) return apiError(503, "Configuración no disponible.");
    const data = { endpoint, p256dh: keys.p256dh, auth: keys.auth };
    await getPrisma().pushSubscription.upsert({
      where: { sessionId }, create: { sessionId, ...data }, update: data,
    });
    return reply(true);
  } catch {
    return apiError(503, "No se pudieron gestionar los avisos.");
  }
}
