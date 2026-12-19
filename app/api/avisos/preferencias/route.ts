import { apiError, getActor } from "@/lib/api/auth";
import { getPrisma } from "@/lib/db";
import { matchesSender } from "@/lib/offline/owner";
import { parsePreferences } from "@/lib/work-orders/notice-preferences";

async function account(request: Request) {
  const actor = await getActor();
  if (!actor || !request.headers.has("X-SignaJob-Owner") || !matchesSender(request, actor)) return null;
  return { id: actor.userId, companyId: actor.companyId, role: actor.role, active: true };
}

export async function GET(request: Request) {
  const where = await account(request);
  if (!where) return apiError(403, "Revisa tu sesión.");
  const user = await getPrisma().user.findFirst({ where, select: { noticePreferences: true } });
  if (!user) return apiError(403, "Revisa tu sesión.");
  return Response.json({ preferences: parsePreferences(user.noticePreferences) },
    { headers: { "Cache-Control": "private, no-store" } });
}

export async function PUT(request: Request) {
  const where = await account(request);
  if (!where) return apiError(403, "Revisa tu sesión.");
  const preferences = parsePreferences(await request.json().catch(() => null));
  if (!preferences) return apiError(400, "Revisa las opciones y el horario de silencio.");
  if (where.role === "TECHNICIAN") preferences.agendaPush = false;
  const saved = await getPrisma().user.updateMany({ where, data: { noticePreferences: preferences } });
  return saved.count ? Response.json({ ok: true }) : apiError(403, "Revisa tu sesión.");
}
