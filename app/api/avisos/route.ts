import { apiError, getActor } from "@/lib/api/auth";
import { matchesSender } from "@/lib/offline/owner";
import { canReadNotices, listNotices, markRead } from "@/lib/work-orders/notices";

function validId(id: unknown): id is number {
  return typeof id === "number" && Number.isInteger(id) && id > 0 && id <= 2147483647;
}

async function recipient(request: Request) {
  const actor = await getActor();
  if (!actor || !request.headers.has("X-SignaJob-Owner") || !matchesSender(request, actor)) return null;
  return canReadNotices(actor) ? actor : null;
}

export async function GET(request: Request) {
  const actor = await recipient(request);
  if (!actor) return apiError(403, "Abre la sesión para consultar avisos.");
  const params = new URL(request.url).searchParams;
  const before = params.get("before");
  if (before !== null && !validId(Number(before))) return apiError(400, "Página no válida.");
  const result = await listNotices(actor, before === null ? undefined : Number(before), params.get("detail") === "1");
  return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const actor = await recipient(request);
  if (!actor) return apiError(403, "Abre la sesión para gestionar avisos.");
  const body = await request.json().catch(() => null);
  if (!validId(body?.id) || typeof body.through !== "boolean") {
    return apiError(400, "Indica el aviso que quieres marcar.");
  }
  await markRead(actor, body.id, body.through);
  return Response.json({ ok: true });
}
