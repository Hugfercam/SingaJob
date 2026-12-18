import { createHash, timingSafeEqual } from "node:crypto";
import { cleanupConfig, runCleanup } from "@/lib/site-cleanup";

const digest = (value: string) => createHash("sha256").update(value).digest();

function reply(status: number, body: object) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request) {
  // Next también puede delegar HEAD en GET. Solo admitir la llamada exacta de Cron.
  if (request.method !== "GET") return reply(405, { ok: false });
  const auth = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32 || /\s/.test(secret) ||
      !timingSafeEqual(digest(auth), digest("Bearer " + secret))) {
    return reply(401, { ok: false });
  }
  if (new URL(request.url).search) return reply(400, { ok: false });
  const config = cleanupConfig();
  if (!config) return reply(503, { ok: false, error: "Configuración de conservación inválida." });
  try {
    const report = await runCleanup(config);
    const backlog = config.mode === "delete" && (report.remaining.checks > 0 || report.remaining.access > 0);
    console.info("Conservación de verificaciones", report);
    return reply(backlog ? 503 : 200, { ok: !backlog, ...report });
  } catch {
    console.error("No se pudo completar la tarea de conservación.");
    return reply(503, { ok: false });
  }
}
