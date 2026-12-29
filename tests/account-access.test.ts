import { readFileSync, readdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { changeAccess, listTeamAccess } from "@/lib/team/access";
import { createSession, readSession, SESSION_COOKIE } from "@/lib/auth/session";
import { requestPasswordReset, setNewPassword } from "@/lib/auth/reset-actions";
import { hashSessionToken } from "@/lib/auth/token";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { RESET_INVALID_MESSAGE, RESET_REQUEST_MESSAGE } from "@/lib/auth/password-reset";
import { login } from "@/lib/auth/actions";

const db = new PGlite("memory://");
const server = new PGLiteSocketServer({ db, host: "127.0.0.1", port: 0 });
let prisma: PrismaClient;
const f = vi.hoisted(() => ({ role: vi.fn(), cookie: vi.fn(), send: vi.fn(), headers: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPrisma: () => prisma }));
vi.mock("@/lib/auth/guards", () => ({ requireRole: f.role }));
vi.mock("@/lib/email/client", () => ({ sendEmail: f.send }));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: f.cookie }), headers: f.headers }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(url); } }));

beforeAll(async () => {
  for (const dir of readdirSync("prisma/migrations").filter(d => /^\d/.test(d)).sort()) {
    await db.exec(readFileSync(`prisma/migrations/${dir}/migration.sql`, "utf8"));
  }
  await server.start();
  const adapter = new PrismaPg({ connectionString: "postgresql://postgres@" + server.getServerConn() + "/postgres", max: 1 });
  prisma = new PrismaClient({ adapter });
  vi.stubEnv("BETA_CODES", "");
  vi.stubEnv("APP_URL", "https://example.invalid");
}, 30000);

afterAll(async () => {
  vi.unstubAllEnvs();
  await prisma?.$disconnect();
  await server.stop();
  await db.close();
}, 20000);

beforeEach(async () => {
  vi.resetAllMocks();
  f.headers.mockResolvedValue(new Headers());
  f.role.mockResolvedValue({ company: { id: "a" }, user: { id: "admin" }, sessionId: "office" });
  f.send.mockResolvedValue({ ok: true });
  await db.exec(`
    TRUNCATE companies, auth_attempts CASCADE;
    INSERT INTO companies (id,name,"updatedAt") VALUES ('a','A',now()), ('b','B',now());
    INSERT INTO users (id,name,"companyId",email,"passwordHash",role,"updatedAt") VALUES
      ('admin','A','a','a@example.invalid','test','ADMIN',now()),
      ('t','T','a','t@example.invalid','test','TECHNICIAN',now()),
      ('other','B','b','b@example.invalid','test','MANAGER',now());
    INSERT INTO sessions (id,"userId","tokenHash","expiresAt") VALUES
      ('office','admin','office-test',now()+interval '1 day'),('field','t','field-test',now()+interval '1 day');
    INSERT INTO push_subscriptions (id,"sessionId",endpoint,p256dh,auth)
      VALUES ('p','field','https://example.invalid/push','test','test');
    INSERT INTO password_resets (id,"userId","tokenHash","expiresAt") VALUES ('r','t','test',now()+interval '1 hour');
    INSERT INTO time_entries (id,"userId","companyId","updatedAt") VALUES ('e','t','a',now());
  `);
});

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [k,v] of Object.entries(values)) data.set(k,v);
  return data;
}
const change = (operation: string, version = "0", id = "t", confirm = "yes") =>
  changeAccess(form({ id, operation, version, confirm, companyId: "b" }));

it.each(["expired", "idle", "inactive", "valid"])("comprueba la sesión y la actividad de la cuenta · %s", async state => {
  const token = randomUUID();
  f.headers.mockResolvedValue(new Headers({ cookie: SESSION_COOKIE + "=" + token }));
  await prisma.session.update({ where: { id: "field" }, data: {
    tokenHash: hashSessionToken(token),
    expiresAt: new Date(Date.now() + (state === "expired" ? -1000 : 3600000)),
    lastUsedAt: new Date(Date.now() - (state === "idle" ? 8 * 86400000 : 7200000)),
  } });
  if (state === "inactive") await prisma.user.update({ where: { id: "t" }, data: { active: false } });
  const session = await readSession();
  if (state === "valid") expect(session?.user.id).toBe("t");
  else {
    expect(session).toBeNull();
    expect(await prisma.pushSubscription.count()).toBe(0);
  }
});

it("solo administración puede gestionar otras cuentas de la empresa", async () => {
  expect((await listTeamAccess()).map(u => u.id)).toEqual(["t"]);
  for (const id of ["admin", "other"]) expect((await change("suspend", "0", id)).error).toBeTruthy();
  expect((await change("suspend", "0", "t", "")).error).toBeTruthy();
  expect(f.role).toHaveBeenCalledWith("ADMIN");
  await prisma.user.update({ where: { id: "admin" }, data: { role: "MANAGER" } });
  expect((await change("suspend")).error).toBeTruthy();
  expect(await prisma.user.count({ where: { active: true } })).toBe(3);
});

it("suspende, retira sesiones, enlaces y push, conserva fichajes y permite reactivar", async () => {
  expect((await change("suspend")).message).toBeTruthy();
  expect(await prisma.session.count()).toBe(1);
  expect(await prisma.pushSubscription.count()).toBe(0);
  expect(await prisma.passwordReset.count({ where: { usedAt: null } })).toBe(0);
  expect(await prisma.timeEntry.count()).toBe(1);
  expect(await createSession("t", {}, 1)).toBe(false);
  expect((await change("restore")).error).toBeTruthy();
  expect((await change("restore", "1")).message).toBeTruthy();
  expect(await createSession("t", {}, 0)).toBe(false);
  expect(await createSession("t", {}, 2)).toBe(true);
  expect(f.cookie).toHaveBeenCalledTimes(1);
  expect(await prisma.pushSubscription.count()).toBe(0);
});

it("revoca sin suspender, rechaza una segunda orden antigua y respeta sesiones de terceros", async () => {
  expect((await change("revoke")).message).toBeTruthy();
  expect((await change("suspend")).error).toBeTruthy();
  expect(await prisma.user.count({ where: { active: true } })).toBe(3);
  expect(await prisma.session.findMany({ select: { id: true } })).toEqual([{ id: "office" }]);
  await prisma.session.deleteMany();
  expect((await change("suspend", "1")).error).toBeTruthy();
});

it("la recuperación responde igual y limita las solicitudes sin enviar correo real", async () => {
  const request = (email: string) => requestPasswordReset(null, form({ email }));
  for (let i = 0; i < 6; i++) expect(await request("t@example.invalid")).toEqual({ ok: RESET_REQUEST_MESSAGE });
  expect(await request("missing@example.invalid")).toEqual({ ok: RESET_REQUEST_MESSAGE });
  expect(f.send).toHaveBeenCalledTimes(5);
  expect(await prisma.passwordReset.count({ where: { usedAt: null } })).toBe(1);
});

it("solo consume una vez el enlace, cierra las sesiones y permite acceder con la nueva contraseña", async () => {
  const token = randomUUID();
  const password = " " + randomUUID() + " ";
  const email = "t@example.invalid";
  await prisma.passwordReset.update({ where: { id: "r" }, data: { tokenHash: hashSessionToken(token) } });
  for (let i = 0; i < 6; i++) await checkRateLimit("login:" + email);
  const responses = await Promise.allSettled([1, 2].map(() => setNewPassword(null, form({ token, password, repeat: password }))));
  expect(responses.filter(r => r.status === "rejected" && r.reason.message === "/login?recuperada=1")).toHaveLength(1);
  expect(responses).toContainEqual({ status: "fulfilled", value: { error: RESET_INVALID_MESSAGE } });
  expect(await prisma.session.count({ where: { userId: "t" } })).toBe(0);
  expect(await prisma.pushSubscription.count()).toBe(0);
  await expect(login(null, form({ email, password }))).rejects.toThrow("/panel");
  expect(f.cookie).toHaveBeenCalledTimes(1);
}, 15000);
