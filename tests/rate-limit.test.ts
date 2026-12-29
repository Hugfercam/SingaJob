import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { checkRateLimit, resetRateLimit } from "@/lib/auth/rate-limit";

const db = new PGlite("memory://");
vi.mock("@/lib/db", () => ({
  getPrisma: () => ({
    $queryRaw: async (parts: TemplateStringsArray, ...values: unknown[]) => {
      const sql = parts.reduce((s, part, index) => s + "$" + index + part);
      return (await db.query(sql, values)).rows;
    },
    authAttempt: {
      deleteMany: ({ where }: { where: { digest: string; revision: string } }) =>
        db.query("DELETE FROM auth_attempts WHERE digest = $1 AND revision = $2", [where.digest, where.revision]),
    },
  }),
}));

beforeAll(async () => {
  await db.exec("CREATE TABLE users (id text primary key)");
  await db.exec(readFileSync("prisma/migrations/20261229001000_shared_access/migration.sql", "utf8"));
}, 30000);
afterAll(async () => { await db.close(); });

async function exhaust(key: string) {
  for (let i = 0; i < 5; i++) expect((await checkRateLimit(key)).allowed).toBe(true);
  const blocked = await checkRateLimit(key);
  expect(blocked.allowed).toBe(false);
  expect(blocked.retryAfterMs).toBeGreaterThan(0);
  expect(blocked.retryAfterMs).toBeLessThanOrEqual(900000);
  return blocked;
}

it("admite cinco solicitudes y las siguientes no alargan el plazo", async () => {
  const key = "login:uno@example.invalid";
  const first = await exhaust(key);
  expect((await checkRateLimit(key)).retryAfterMs).toBeLessThanOrEqual(first.retryAfterMs);
});

it("comparte el contador ante solicitudes simultáneas", async () => {
  const results = await Promise.all(Array.from({ length: 12 }, () => checkRateLimit("login:lote")));
  expect(results.filter(r => r.allowed)).toHaveLength(5);
});

it("separa acceso, beta y recuperación sin guardar el correo en la tabla", async () => {
  const email = "dos@example.invalid";
  await exhaust("login:" + email);
  for (const key of ["login:otra", "reset:" + email, "beta:" + email]) {
    expect((await checkRateLimit(key)).allowed).toBe(true);
  }
  expect(JSON.stringify((await db.query("SELECT * FROM auth_attempts")).rows)).not.toContain(email);
});

it("reinicia una ventana vencida y retira otras caducadas", async () => {
  const key = "login:caduca";
  const blocked = await exhaust(key);
  const other = await checkRateLimit("reset:caduca");
  await db.query('UPDATE auth_attempts SET "expiresAt" = now() WHERE digest IN ($1, $2)', [blocked.digest, other.digest]);
  expect((await checkRateLimit(key)).allowed).toBe(true);
  expect((await db.query("SELECT * FROM auth_attempts WHERE digest = $1", [other.digest])).rows).toHaveLength(0);
});

it("un éxito libera el contador que le corresponde", async () => {
  const key = "beta:valido";
  await resetRateLimit(await checkRateLimit(key));
  await exhaust(key);
});

it("un éxito antiguo no elimina intentos posteriores", async () => {
  const key = "login:tardio";
  const old = await checkRateLimit(key);
  await checkRateLimit(key);
  await resetRateLimit(old);
  for (let i = 0; i < 3; i++) expect((await checkRateLimit(key)).allowed).toBe(true);
  expect((await checkRateLimit(key)).allowed).toBe(false);
});
