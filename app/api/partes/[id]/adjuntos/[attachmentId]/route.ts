import { matchesSender } from "@/lib/offline/owner";
import { apiError, apiOk, getActor } from "@/lib/api/auth";
import { deleteAttachment } from "@/lib/attachments/service";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; attachmentId: string }> },
) {
  const actor = await getActor();

  if (!actor) {
    return apiError(401, "Tu sesión ha caducado. Vuelve a entrar.");
  }

  if (!matchesSender(request, actor)) {
    return apiError(401, "Vuelve a entrar con la cuenta que guardó el cambio.");
  }

  const { id, attachmentId } = await params;
  const result = await deleteAttachment(actor, id, attachmentId);

  if (!result.ok) {
    return apiError(result.status, result.error);
  }

  return apiOk({});
}
