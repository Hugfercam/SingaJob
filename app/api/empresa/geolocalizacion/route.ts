import { getActor, apiError } from "@/lib/api/auth";
import { getPrisma } from "@/lib/db";
import { matchesSender } from "@/lib/offline/owner";
import { emptyDraft, parseDraft } from "@/lib/site-policy";

async function admin(request: Request) {
  const actor = await getActor();
  if (actor?.role !== "ADMIN" || !request.headers.has("X-SignaJob-Owner") ||
      !matchesSender(request, actor)) return null;
  return { companyId: actor.companyId, actorId: actor.userId };
}

function reply(value: object) {
  return Response.json(value, { headers: { "Cache-Control": "private, no-store" } });
}

// Caducidad operativa de la traza de administración, independiente de los resultados.
function auditExpiry() {
  return new Date(Date.now() + 30 * 86400000);
}

export async function GET(request: Request) {
  const account = await admin(request);
  if (!account) return apiError(403, "Abre la sesión de administración.");
  const { companyId } = account;
  try {
    const data = await getPrisma().$transaction(async tx => {
      const row = await tx.sitePolicy.findUnique({
        where: { companyId }, select: { draft: true, revision: true },
      });
      const draft = row ? parseDraft(row.draft) : emptyDraft;
      if (!draft) throw new Error("Formato de política desconocido");
      const revision = row?.revision ?? 0;
      await tx.sitePrivacyAccess.create({
        data: { ...account, kind: "READ_DRAFT", revision, expiresAt: auditExpiry() },
      });
      return { draft, revision };
    });
    return reply(data);
  } catch {
    return apiError(503, "No se pudo consultar la política.");
  }
}

export async function PUT(request: Request) {
  const account = await admin(request);
  if (!account) return apiError(403, "Abre la sesión de administración.");
  const body = await request.json().catch(() => null);
  const draft = parseDraft(body?.draft);
  const revision = body?.revision;
  if (!draft || !Number.isInteger(revision) || revision < 0 || revision >= 2147483647 ||
      Object.keys(body).some(key => key !== "draft" && key !== "revision")) {
    return apiError(400, "Revisa los datos del borrador.");
  }
  const { companyId } = account;
  try {
    const saved = await getPrisma().$transaction(async tx => {
      const result = revision === 0
        ? await tx.sitePolicy.createMany({ data: [{ companyId, draft }], skipDuplicates: true })
        : await tx.sitePolicy.updateMany({
            where: { companyId, revision, enabled: false },
            data: { draft, revision: { increment: 1 } },
          });
      if (!result.count) return false;
      await tx.sitePrivacyAccess.create({
        data: { ...account, kind: "SAVE_DRAFT", revision: revision + 1, expiresAt: auditExpiry() },
      });
      return true;
    });
    return saved ? reply({ revision: revision + 1 })
      : apiError(409, "Otra persona modificó la política. Revisa la versión actual antes de guardar.");
  } catch {
    return apiError(503, "No se pudo guardar la política.");
  }
}
