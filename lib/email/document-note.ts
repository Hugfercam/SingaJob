export const noteLimit = 600;

// Las versiones anteriores de la PWA envían un POST sin cuerpo.
export async function readDocumentNote(request: Request): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let raw = "";
  try {
    let bytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 4096) {
        await reader.cancel();
        return null;
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    if (!raw) return "";
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return null;
    const input = JSON.parse(raw);
    if (typeof input?.note !== "string" || input.note.length > noteLimit) return null;
    return input.note.replace(/\r\n?/g, "\n").trim();
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
