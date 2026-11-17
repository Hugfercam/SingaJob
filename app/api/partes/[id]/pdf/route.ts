import { apiError, getActor } from "@/lib/api/auth";
import { buildAlbaran } from "@/lib/pdf/build";
import { renderAlbaran } from "@/lib/pdf/render";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getActor();

  if (!actor) {
    return apiError(401, "Tu sesión ha caducado. Vuelve a entrar.");
  }

  const { id } = await params;
  const built = await buildAlbaran({
    companyId: actor.companyId,
    viewer: { role: actor.role, userId: actor.userId },
    workOrderId: id,
  });

  if (!built) {
    return apiError(404, "Ese parte no existe.");
  }

  const pdf = await renderAlbaran(built.data);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${built.fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
