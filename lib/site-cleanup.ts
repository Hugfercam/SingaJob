import { Prisma } from "@/lib/generated/prisma/client";
import { getPrisma } from "@/lib/db";
import { ACCESS_DAYS } from "./site-retention";

type Mode = "simulate" | "delete";
type Config = { mode: Mode; companies: string[] };
type Counts = { checks: number; access: number; pendingReviews: number };
const BATCH = 500;
const MAX_BATCHES = 10;

// Configuración exclusivamente del servidor. Una lista vacía nunca autoriza borrados.
export function cleanupConfig(): Config | null {
  const mode = process.env.SITE_RETENTION_MODE || "simulate";
  const list = process.env.SITE_RETENTION_COMPANY_IDS?.trim();
  const companies = list ? [...new Set(list.split(",").map(id => id.trim()))] : [];
  if (mode !== "simulate" && mode !== "delete") return null;
  if (companies.some(id => !/^[a-zA-Z0-9_-]{1,128}$/.test(id))) return null;
  if (mode === "delete" && !companies.length) return null;
  return { mode, companies };
}

// Los dos recorridos comparten el mismo instante UTC y los mismos filtros.
// El propietario de un resultado se deduce del parte y se contrasta con el trabajador.
function candidates(companies: string[], cutoff: string) {
  const limit = Prisma.sql`LEAST(${cutoff}::timestamp, CURRENT_TIMESTAMP AT TIME ZONE 'UTC')`;
  const checks = Prisma.sql`
    FROM site_checks c
    JOIN work_orders w ON w.id = c."workOrderId"
    JOIN users u ON u.id = c."workerId" AND u."companyId" = w."companyId"
    WHERE c."expiresAt" <= ${limit}
    ${companies.length ? Prisma.sql`AND w."companyId" IN (${Prisma.join(companies)})` : Prisma.empty}`;
  const access = Prisma.sql`
    FROM site_privacy_access a
    WHERE (a."expiresAt" <= ${limit} OR a."createdAt" <= ${limit} - ${ACCESS_DAYS}::int * INTERVAL '1 day')
    ${companies.length ? Prisma.sql`AND a."companyId" IN (${Prisma.join(companies)})` : Prisma.empty}`;
  return { checks, access };
}

export async function runCleanup(config: Config, now = new Date()) {
  const { mode, companies } = config;
  if (mode === "delete" && !companies.length) throw new Error("Falta el ámbito de conservación.");
  const db = getPrisma();
  const cutoff = now.toISOString();
  const { checks, access } = candidates(companies, cutoff);
  const count = async () => {
    const [remaining] = await db.$queryRaw<Counts[]>(Prisma.sql`
      SELECT count(*)::int AS checks,
        (count(*) FILTER (WHERE c."reviewRequestedAt" IS NOT NULL AND c."reviewedAt" IS NULL))::int AS "pendingReviews",
        (SELECT count(*)::int ${access}) AS access
      ${checks}`);
    return remaining;
  };
  const deleted: Counts = { checks: 0, access: 0, pendingReviews: 0 };
  if (mode === "delete") {
    for (let i = 0; i < MAX_BATCHES; i++) {
      // Una sentencia atómica por lote. Los reintentos omiten las filas ya eliminadas
      // y las ejecuciones concurrentes no esperan por las filas de otro lote.
      const [batch] = await db.$queryRaw<Counts[]>(Prisma.sql`
        WITH removed_access AS (
          DELETE FROM site_privacy_access WHERE id IN (
            SELECT a.id ${access} ORDER BY a."expiresAt", a.id
            LIMIT ${BATCH} FOR UPDATE OF a SKIP LOCKED
          ) RETURNING 1
        ), removed_checks AS (
          DELETE FROM site_checks WHERE id IN (
            SELECT c.id ${checks} ORDER BY c."expiresAt", c.id
            LIMIT ${BATCH} FOR UPDATE OF c SKIP LOCKED
          ) RETURNING "reviewRequestedAt", "reviewedAt"
        )
        SELECT count(*)::int AS checks,
          (count(*) FILTER (WHERE "reviewRequestedAt" IS NOT NULL AND "reviewedAt" IS NULL))::int AS "pendingReviews",
          (SELECT count(*)::int FROM removed_access) AS access
        FROM removed_checks`);
      deleted.access += batch.access;
      deleted.checks += batch.checks;
      deleted.pendingReviews += batch.pendingReviews;
      if (batch.access < BATCH && batch.checks < BATCH) break;
    }
  }
  return { mode, cutoff, deleted, remaining: await count() };
}
