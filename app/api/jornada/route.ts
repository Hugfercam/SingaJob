import { matchesSender } from "@/lib/offline/owner";
import { apiError, getActor } from "@/lib/api/auth";
import { clockIn, clockOut } from "@/lib/time-tracking/service";

type Body = {
  action?: unknown;
  workOrderId?: unknown;
  operationId?: unknown;
  location?: { latitude?: unknown; longitude?: unknown } | null;
};

/**
 * Fichaje desde el móvil.
 *
 * Va por ruta de API y no por Server Action para que la cola sin conexión pueda
 * guardarlo y reproducirlo (D-009). `operationId` lo hace idempotente.
 */
export async function POST(request: Request) {
  const actor = await getActor();

  if (!actor) {
    return apiError(401, "Tu sesión ha caducado. Vuelve a entrar.");
  }

  if (!matchesSender(request, actor)) {
    return apiError(401, "Vuelve a entrar con la cuenta que guardó el cambio.");
  }

  let body: Body;

  try {
    body = (await request.json()) as Body;
  } catch {
    return apiError(400, "No se pudo leer lo que se envió.");
  }

  const action = body.action === "out" ? "out" : body.action === "in" ? "in" : null;

  if (!action) {
    return apiError(400, "Falta indicar si es entrada o salida.");
  }

  const latitude = typeof body.location?.latitude === "number" ? body.location.latitude : null;
  const longitude =
    typeof body.location?.longitude === "number" ? body.location.longitude : null;

  const location =
    latitude !== null && longitude !== null ? { latitude, longitude } : undefined;

  const operationId =
    typeof body.operationId === "string" && body.operationId.length > 0
      ? body.operationId
      : null;

  const result =
    action === "in"
      ? await clockIn({
          role: actor.role,
          companyId: actor.companyId,
          userId: actor.userId,
          workOrderId: typeof body.workOrderId === "string" ? body.workOrderId : null,
          location,
          operationId,
        })
      : await clockOut({
          companyId: actor.companyId,
          userId: actor.userId,
          location,
          operationId,
        });

  if (!result.ok) {
    // Un fichaje repetido no es un error del usuario: la cola pudo reenviarlo.
    if (result.code === "duplicate") {
      return Response.json({ ok: true });
    }

    return apiError(400, result.error);
  }

  return Response.json({ ok: true });
}
