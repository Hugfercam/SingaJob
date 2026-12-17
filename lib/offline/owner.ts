/** Identifica la cola local, nunca sustituye a la sesión ni concede permisos. */
export function ownerKey(companyId: string, userId: string) {
  return `${companyId}:${userId}`;
}

// Otra pestaña puede haber cambiado la sesión desde que se abrió esta pantalla.
export function matchesSender(request: Request, actor: { companyId: string; userId: string }) {
  const expected = request.headers.get("X-SignaJob-Owner");
  return expected === null || expected === ownerKey(actor.companyId, actor.userId);
}
