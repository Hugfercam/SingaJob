import { getActor, apiError } from "@/lib/api/auth";
import { matchesSender } from "@/lib/offline/owner";
import { activeSites } from "@/lib/dashboard/site-map";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor || (actor.role !== "ADMIN" && actor.role !== "MANAGER") ||
      !request.headers.has("X-SignaJob-Owner") || !matchesSender(request, actor)) {
    return apiError(403, "Abre la sesión de oficina para consultar las obras.");
  }
  try {
    const sites = await activeSites(actor);
    return Response.json({ sites }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return apiError(503, "No se pudo consultar el mapa de obras.");
  }
}
