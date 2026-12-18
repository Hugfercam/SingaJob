import { randomBytes } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterEach, expect, it, vi } from "vitest";
import type { Prisma } from "@/lib/generated/prisma/client";
import { GET } from "@/app/api/cron/conservacion/route";
import { runCleanup } from "@/lib/site-cleanup";
import { accessExpiry, resultExpiry } from "@/lib/site-retention";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ getPrisma: () => ({ $queryRaw: query }) }));

const now = new Date("2024-02-01T00:00:00Z");
const zero = { checks: 0, pendingReviews: 0, access: 0 };
const key = randomBytes(32).toString("hex");
function request(method = "GET", suffix = "") {
  return new Request("https://example.org/api/cron/conservacion" + suffix, {
    method, headers: { authorization: "Bearer " + key },
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  query.mockReset();
});

it("limita cada acceso al primero de los dos vencimientos", () => {
  expect(accessExpiry(undefined, now)).toEqual(new Date("2024-03-02T00:00:00Z"));
  expect(accessExpiry(resultExpiry(now, 31), now)).toEqual(accessExpiry(undefined, now));
  expect(accessExpiry(resultExpiry(now, 1), now)).toEqual(resultExpiry(now, 1));
});

it("rechaza accesos, parámetros y ámbitos inseguros antes de consultar", async () => {
  for (const secret of ["", "corto", key + "x"]) {
    vi.stubEnv("CRON_SECRET", secret);
    expect((await GET(request())).status).toBe(401);
  }
  vi.stubEnv("CRON_SECRET", key);
  expect((await GET(request("HEAD"))).status).toBe(405);
  expect((await GET(request("GET", "?mode=delete"))).status).toBe(400);
  vi.stubEnv("SITE_RETENTION_MODE", "delete");
  for (const list of ["", "*", "empresa,", "a b"]) {
    vi.stubEnv("SITE_RETENTION_COMPANY_IDS", list);
    expect((await GET(request())).status).toBe(503);
  }
  await expect(runCleanup({mode: "delete", companies: []})).rejects.toThrow();
  expect(query).not.toHaveBeenCalled();
});

it("solo cuenta por defecto y no expone errores internos", async () => {
  vi.stubEnv("CRON_SECRET", key);
  vi.stubEnv("SITE_RETENTION_MODE", undefined);
  vi.stubEnv("SITE_RETENTION_COMPANY_IDS", undefined);
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  query.mockResolvedValueOnce([zero]).mockRejectedValueOnce(new Error("detalle interno"));
  const response = await GET(request());
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(await response.json()).toMatchObject({ mode: "simulate", deleted: zero });
  expect(query.mock.calls[0][0].text).not.toMatch(/delete/i);
  const failure = await GET(request());
  expect(failure.status).toBe(503);
  expect(await failure.json()).toEqual({ ok: false });
});

it("señala trabajo pendiente al alcanzar el límite por ejecución", async () => {
  vi.stubEnv("CRON_SECRET", key);
  vi.stubEnv("SITE_RETENTION_MODE", "delete");
  vi.stubEnv("SITE_RETENTION_COMPANY_IDS", "demo");
  vi.spyOn(console, "info").mockImplementation(() => {});
  query.mockResolvedValue([{ ...zero, access: 500 }]);
  const response = await GET(request());
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ deleted: {access: 5000}, remaining: {access: 500} });
});

it("simula y depura por empresa en PostgreSQL en memoria, con reintento tras un lote", async () => {
  const db = new PGlite("memory://");
  try {
    for (const dir of readdirSync("prisma/migrations").filter(d => /^\d/.test(d)).sort()) {
      await db.exec(readFileSync("prisma/migrations/" + dir + "/migration.sql", "utf8"));
    }
    await db.exec(`
      INSERT INTO companies(id,name,"updatedAt") VALUES ('a','A',now()), ('b','B',now());
      INSERT INTO users(id,"companyId",name,email,role,"updatedAt","passwordHash")
        VALUES ('u','a','A','a@example.org','MANAGER',now(),'fixture'), ('v','b','B','b@example.org','MANAGER',now(),'fixture');
      INSERT INTO clients(id,"companyId",name,"updatedAt") VALUES ('c','a','A',now()), ('d','b','B',now());
      INSERT INTO work_orders(id,"companyId","clientId",title,"updatedAt") VALUES ('w','a','c','A',now()), ('x','b','d','B',now());
      INSERT INTO site_checks (id,"workOrderId","workerId",moment,result,"occurredAt","expiresAt","policyRevision",reason,"reviewRequestedAt") VALUES
        ('expired','w','u','START','INCONCLUSIVE','2024-01-01','2024-02-01',1,'INDOORS','2024-01-02'),
        ('valid','w','u','END','COMPATIBLE','2024-01-02','2024-02-01 00:00:00.001',1,NULL,NULL),
        ('other','x','v','START','COMPATIBLE','2024-01-01','2024-01-31',1,NULL,NULL);
      INSERT INTO site_privacy_access(id,"companyId","actorId",kind,revision,"createdAt","expiresAt")
        SELECT 'log' || i,'a','u','SAVE_DRAFT',1,'2024-01-02','2024-03-01' FROM generate_series(1,501) i;
      INSERT INTO site_privacy_access(id,"companyId","actorId",kind,revision,"createdAt","expiresAt") VALUES
        ('early','a','u','READ_RESULT',1,'2024-01-31','2024-02-01'),
        ('keep','a','u','SAVE_DRAFT',1,'2024-01-31','2024-02-02'),
        ('other','b','v','SAVE_DRAFT',1,'2024-01-01','2024-01-31');
    `);
    const execute = async (sql: Prisma.Sql) => (await db.query(sql.text, sql.values)).rows;
    query.mockImplementation(execute);
    const config = { mode: "delete" as const, companies: ["a"] };
    expect((await runCleanup({mode:"simulate", companies:[]}, now)).remaining)
      .toEqual({ checks: 2, access: 503, pendingReviews: 1 });
    expect((await runCleanup({...config, mode:"simulate"}, now)).remaining)
      .toEqual({ checks: 1, access: 502, pendingReviews: 1 });
    query.mockImplementationOnce(execute).mockRejectedValueOnce(new Error("interrupción"));
    await expect(runCleanup(config, now)).rejects.toThrow("interrupción");
    expect(await runCleanup(config, now)).toMatchObject({ deleted: {...zero, access: 2}, remaining: zero });
    expect((await runCleanup(config, now)).deleted).toEqual(zero);
    expect((await db.query("SELECT id FROM site_checks ORDER BY id")).rows).toEqual([{id:"other"}, {id:"valid"}]);
    expect((await db.query("SELECT id FROM site_privacy_access ORDER BY id")).rows).toEqual([{id:"keep"}, {id:"other"}]);
    expect((await db.query("SELECT id FROM work_orders")).rows).toHaveLength(2);
  } finally {
    await db.close();
  }
}, 60000);
