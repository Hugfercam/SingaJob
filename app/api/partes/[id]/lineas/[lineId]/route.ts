import { apiError, getActor } from "@/lib/api/auth";
import { removeLine } from "@/lib/work-orders/lines";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; lineId: string }> },
) {
  const actor = await getActor();

  if (!actor) {
    return apiError(401, "Tu sesión ha caducado. Vuelve a entrar.");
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
