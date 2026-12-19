import { cronReply as reply, rejectCronRequest } from "@/lib/cron-request";
import { cleanupConfig, runCleanup } from "@/lib/site-cleanup";

export async function GET(request: Request) {
  const rejected = rejectCronRequest(request);
  if (rejected) return rejected;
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
