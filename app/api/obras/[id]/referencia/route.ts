import { apiError, getActor } from "@/lib/api/auth";
import { getPrisma } from "@/lib/db";
import { matchesSender } from "@/lib/offline/owner";
import { validReference } from "@/lib/work-orders/site-check";

type Context = { params: Promise<{ id: string }> };
async function project(request: Request, context: Context) {
  const actor = await getActor();
  if (actor?.role !== "ADMIN" || !request.headers.has("X-SignaJob-Owner") ||
      !matchesSender(request, actor)) return null;
  const { id } = await context.params;
  return getPrisma().project.findFirst({
    where: { id, companyId: actor.companyId, client: { companyId: actor.companyId } },
    select: { id: true, siteReference: true },
  });
}

export async function GET(request: Request, context: Context) {
  const row = await project(request, context);
  if (!row) return apiError(403, "No se puede consultar esta obra.");
  return Response.json({ reference: row.siteReference }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PUT(request: Request, context: Context) {
  const row = await project(request, context);
  if (!row) return apiError(403, "No se puede modificar esta obra.");
  const input = await request.json().catch(() => null);
  const previous = input?.previous;
  if (input?.confirmed !== true || !validReference(input)) return apiError(400, "Revisa la referencia de la obra.");
  const { latitude, longitude, radiusMeters } = input;
  const data = { latitude, longitude, radiusMeters, validatedAt: new Date() };
  const projectId = row.id;
  const ref = row.siteReference;
  const conflict = () => apiError(409, "La referencia ha cambiado. Recarga la ficha.");
  if ((ref?.validatedAt.toISOString() ?? null) !== previous) return conflict();
  const saved = ref
    ? await getPrisma().siteReference.updateMany({ where: { projectId, validatedAt: ref.validatedAt }, data })
    : await getPrisma().siteReference.createMany({ data: [{ projectId, ...data }], skipDuplicates: true });
  return saved.count ? Response.json({ validatedAt: data.validatedAt }) : conflict();
}
