export class NoticeError extends Error {}

export function noticeMessage(error: unknown, fallback: string) {
  if (error instanceof NoticeError) return error.message;
  if (error instanceof Error && error.name === "TimeoutError") return "La consulta ha tardado demasiado. Vuelve a intentarlo.";
  return fallback;
}

// Repetir solo las lecturas, incluida la consulta POST de estado del dispositivo.
export async function noticeRequest(path: string, init: RequestInit, readOnly = false) {
  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(path, { ...init, cache: "no-store" });
    } catch (error) {
      if (init.signal?.aborted) throw init.signal.reason ?? error;
      if (!navigator.onLine) throw new NoticeError("Sin conexión. Conéctate a internet y vuelve a intentarlo.");
      if (!readOnly || attempt) throw new NoticeError("No se pudo contactar con SignaJob. Prueba con otra red.");
      await new Promise(resolve => setTimeout(resolve, 750));
      continue;
    }
    if (response.status === 401 || response.status === 403 || response.redirected) {
      throw new NoticeError("No se pudo validar la sesión. Recarga la aplicación y comprueba tu cuenta.");
    }
    if (readOnly && !attempt && [502, 503, 504].includes(response.status)) {
      await new Promise(resolve => setTimeout(resolve, 750));
      continue;
    }
    if (!response.ok) {
      throw new NoticeError("SignaJob no pudo completar la solicitud (HTTP " + response.status + ").");
    }
    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new NoticeError("Respuesta inesperada de SignaJob. Recarga la aplicación.");
    }
    return response;
  }
}
