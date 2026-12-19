import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

export function cronReply(status: number, body: object) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export function rejectCronRequest(request: Request) {
  if (request.method !== "GET") return cronReply(405, { ok: false });
  const auth = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32 || /\s/.test(secret) ||
      !timingSafeEqual(digest(auth), digest("Bearer " + secret))) {
    return cronReply(401, { ok: false });
  }
  if (new URL(request.url).search) return cronReply(400, { ok: false });
  return null;
}
