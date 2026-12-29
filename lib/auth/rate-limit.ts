import { createHash, randomUUID } from "node:crypto";
import { getPrisma } from "@/lib/db";

const MAX_ATTEMPTS = 5;
type Decision = { attempts: number; retryAfterMs: number; revision: string };
export type RateLimitResult = {
  digest: string;
  revision: string;
  allowed: boolean;
  retryAfterMs: number;
};

export function attemptDigest(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

// La clave incluye la operación y el correo normalizado. El correo nunca llega a esta tabla.
export async function checkRateLimit(key: string): Promise<RateLimitResult> {
  const digest = attemptDigest(key);
  const revision = randomUUID();
  // El reloj y el incremento son comunes a todas las instancias. Un rechazo
  // no prolonga el bloqueo. Se retiran lotes pequeños de ventanas ya vencidas.
  const [row] = await getPrisma().$queryRaw<Decision[]>`
    WITH expired AS (
      SELECT digest FROM auth_attempts
      WHERE "expiresAt" <= statement_timestamp() AND digest <> ${digest}
      ORDER BY "expiresAt" LIMIT 32 FOR UPDATE SKIP LOCKED
    ), cleanup AS (
      DELETE FROM auth_attempts USING expired WHERE auth_attempts.digest = expired.digest
    )
    INSERT INTO auth_attempts AS a (digest, attempts, revision, "expiresAt")
    VALUES (${digest}, 1, ${revision}::uuid, statement_timestamp() + interval '15 minutes')
    ON CONFLICT (digest) DO UPDATE SET
      attempts = CASE WHEN a."expiresAt" <= statement_timestamp() THEN 1
                      ELSE LEAST(a.attempts + 1, ${MAX_ATTEMPTS + 1}::int) END,
      revision = EXCLUDED.revision,
      "expiresAt" = CASE WHEN a."expiresAt" <= statement_timestamp() THEN EXCLUDED."expiresAt"
                         ELSE a."expiresAt" END
    RETURNING attempts, revision,
      GREATEST(1, CEIL(EXTRACT(EPOCH FROM ("expiresAt" - statement_timestamp())) * 1000))::int AS "retryAfterMs"
  `;
  const allowed = row.attempts <= MAX_ATTEMPTS;
  return { digest, revision: row.revision, allowed, retryAfterMs: allowed ? 0 : row.retryAfterMs };
}

export async function resetRateLimit(result: RateLimitResult) {
  // Un éxito tardío no borra intentos posteriores.
  await getPrisma().authAttempt.deleteMany({ where: { digest: result.digest, revision: result.revision } });
}
