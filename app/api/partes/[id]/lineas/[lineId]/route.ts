import { matchesSender } from "@/lib/offline/owner";
import { apiError, getActor } from "@/lib/api/auth";
import { removeLine } from "@/lib/work-orders/lines";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; lineId: string }> },
) {
  const actor = await getActor();

  if (!actor) {
    return apiError(401, "Tu sesión ha caducado. Vuelve a entrar.");
  }

  if (!matchesSender(request, actor)) {
    return apiError(401, "Vuelve a entrar con la cuenta que guardó el cambio.");
  }

  const { id, lineId } = await params;

  const result = await removeLine({
    companyId: actor.companyId,
    workOrderId: id,
    lineId,
  });

  if (!result.ok) {
    return apiError(400, result.error);
  }

  return Response.json({ ok: true });
}
