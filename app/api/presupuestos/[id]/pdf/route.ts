import { apiError, getActor } from "@/lib/api/auth";
import { isOfficeRole } from "@/lib/domain/roles";
import { buildQuote } from "@/lib/pdf/quote-build";
import { renderQuote } from "@/lib/pdf/render";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getActor();

  if (!actor) {
    return apiError(401, "Tu sesión ha caducado. Vuelve a entrar.");
  }

  if (!isOfficeRole(actor.role)) return apiError(403, "Solo oficina puede consultar presupuestos.");
  const { id } = await params;
  const built = await buildQuote({ companyId: actor.companyId, quoteId: id });

  if (!built) {
    return apiError(404, "Ese presupuesto no existe.");
  }

  const pdf = await renderQuote(built.data);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${built.fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
