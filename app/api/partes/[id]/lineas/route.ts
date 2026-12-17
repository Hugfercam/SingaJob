import { matchesSender } from "@/lib/offline/owner";
import { apiError, getActor } from "@/lib/api/auth";
import { addLine } from "@/lib/work-orders/lines";

type Body = {
  kind?: unknown;
  description?: unknown;
  quantity?: unknown;
  unitPrice?: unknown;
  operationId?: unknown;
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getActor();

  if (!actor) {
    return apiError(401, "Tu sesión ha caducado. Vuelve a entrar.");
  }

  if (!matchesSender(request, actor)) {
    return apiError(401, "Vuelve a entrar con la cuenta que guardó el cambio.");
  }

  const { id } = await params;
  let body: Body;

  try {
    body = (await request.json()) as Body;
  } catch {
    return apiError(400, "No se pudo leer lo que se envió.");
  }

  const result = await addLine({
    companyId: actor.companyId,
    workOrderId: id,
    userId: actor.userId,
    kind: body.kind === "LABOR" ? "LABOR" : "MATERIAL",
    description: typeof body.description === "string" ? body.description : "",
    quantity: typeof body.quantity === "string" ? body.quantity : String(body.quantity ?? ""),
    unitPrice: typeof body.unitPrice === "string" ? body.unitPrice : String(body.unitPrice ?? ""),
    operationId:
      typeof body.operationId === "string" && body.operationId.length > 0
        ? body.operationId
        : null,
  });

  if (!result.ok) {
    return apiError(400, result.error);
  }

  return Response.json({ ok: true, id: result.id });
}
