import { cronReply, rejectCronRequest } from "@/lib/cron-request";
import { sendAgendaDigests } from "@/lib/clients/agenda-push";

export async function GET(request: Request) {
  const rejected = rejectCronRequest(request);
  if (rejected) return rejected;
  try {
    const report = await sendAgendaDigests();
    return cronReply(report.failed ? 503 : 200, { ok: !report.failed, ...report });
  } catch {
    return cronReply(503, { ok: false });
  }
}
