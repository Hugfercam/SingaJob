import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { getWorkOrder, listWorkOrders, countWorkOrders } from "@/lib/work-orders/queries";
import { workOrderScope } from "@/lib/work-orders/access";
import { changeStatus, saveValues, type Actor } from "@/lib/work-orders/service";
import { addLine, removeLine, listLines } from "@/lib/work-orders/lines";
import { addAttachment, deleteAttachment, listAttachments } from "@/lib/attachments/service";
import { GET as download } from "@/app/api/adjuntos/[id]/route";
import { GET as quotePdf } from "@/app/api/presupuestos/[id]/pdf/route";
import { POST as quoteEmail } from "@/app/api/presupuestos/[id]/enviar/route";
import { buildAlbaran } from "@/lib/pdf/build";
import { clockIn, clockOut, listPeriodEntries, listClockableWorkOrders } from "@/lib/time-tracking/service";
import { getClientDetail } from "@/lib/clients/queries";
import { setClientStatus } from "@/lib/clients/actions";
import { getQuoteDetail } from "@/lib/quotes/queries";
import { costReport } from "@/lib/costs/queries";
import { saveCost } from "@/lib/costs/actions";
import { getTeamMember } from "@/lib/team/queries";
import { listTeamAccess } from "@/lib/team/access";
import { assignWorkOrder } from "@/lib/team/actions";

const db = new PGlite("memory://");
const server = new PGLiteSocketServer({ db, host: "127.0.0.1", port: 0 });
let prisma: PrismaClient;
const f = vi.hoisted(() => ({ session: vi.fn(), send: vi.fn(), render: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPrisma: () => prisma }));
vi.mock("@/lib/auth/session", () => ({ readSession: f.session, IDLE_DAYS: 7 }));
vi.mock("@/lib/email/client", () => ({ sendEmail: f.send, isEmailConfigured: () => true }));
vi.mock("@/lib/pdf/render", () => ({ renderQuote: f.render }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(url); } }));

const admin = { userId: "a1", companyId: "a", role: "ADMIN" } as const;
const manager = { ...admin, userId: "a2", role: "MANAGER" } as const;
const tech = { ...admin, userId: "t", role: "TECHNICIAN" } as const;
const other = { ...tech, userId: "u" };
function as(actor: Actor) {
  f.session.mockResolvedValue({ company: { id: actor.companyId }, user: { id: actor.userId, ...actor } });
}
const file = { kind: "PHOTO", mimeType: "image/png", fileName: "foto.png", bytes: Buffer.from([1, 2]), operationId: "demo" };
const line = { kind: "MATERIAL", description: "Azulejo", quantity: "2", unitPrice: "5", operationId: "line" } as const;
const req = () => new Request("https://example.invalid/");
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeAll(async () => {
  for (const dir of readdirSync("prisma/migrations").filter(d => /^\d/.test(d)).sort()) {
    await db.exec(readFileSync(`prisma/migrations/${dir}/migration.sql`, "utf8"));
  }
  await server.start();
  prisma = new PrismaClient({ adapter: new PrismaPg({
    connectionString: "postgresql://postgres@" + server.getServerConn() + "/postgres", max: 1,
  }) });
}, 30000);
afterAll(async () => {
  await prisma?.$disconnect();
  await server.stop();
  await db.close();
}, 20000);

beforeEach(async () => {
  vi.resetAllMocks();
  f.render.mockResolvedValue(Buffer.from("muestra"));
  as(tech);
  await db.exec(`
    TRUNCATE companies, attachment_files CASCADE;
    INSERT INTO companies (id,name,"updatedAt") VALUES ('a','A',now()), ('b','B',now());
    INSERT INTO users (id,name,"companyId",email,"passwordHash",role,"updatedAt") VALUES
      ('a1','A','a','a@example.invalid','test','ADMIN',now()),
      ('a2','M','a','m@example.invalid','test','MANAGER',now()),
      ('t','T','a','t@example.invalid','test','TECHNICIAN',now()),
      ('u','U','a','u@example.invalid','test','TECHNICIAN',now()),
      ('b1','B','b','b@example.invalid','test','ADMIN',now());
    INSERT INTO clients (id,name,"companyId","updatedAt") VALUES ('c','Cliente A','a',now()),('d','Cliente B','b',now());
    INSERT INTO projects (id,name,"companyId","clientId","updatedAt") VALUES ('p','P','a','c',now()),('r','R','b','d',now());
    INSERT INTO work_orders (id,title,"companyId","clientId","assignedToId","updatedAt") VALUES
      ('w','Trabajo T','a','c','t',now()),('v','Trabajo U','a','c','u',now()),
      ('free','Libre','a','c',null,now()),('z','Trabajo B','b','d','b1',now());
    INSERT INTO quotes (id,"companyId","clientId",number,title,"updatedAt") VALUES
      ('q','a','c','1','Presupuesto A',now()),('s','b','d','1','Presupuesto B',now());
  `);
});

it.each([admin, manager])("oficina solo ve y gestiona su empresa · $role", async actor => {
  as(actor);
  expect((await listWorkOrders("a", actor)).map(o => o.id).sort()).toEqual(["free", "v", "w"]);
  expect(await getWorkOrder("a", "z", actor)).toBeNull();
  expect(await getClientDetail("a", "d")).toBeNull();
  expect((await getClientDetail("a", "c"))?.workOrders).toHaveLength(3);
  expect(await getTeamMember("a", "b1")).toBeNull();
  expect((await costReport()).rows.map(r => r.project.id)).toEqual(["p"]);
  expect(await getQuoteDetail("a", "s")).toBeNull();
  expect((await quotePdf(req(), ctx("q"))).status).toBe(200);
  expect((await quotePdf(req(), ctx("s"))).status).toBe(404);
  expect((await quoteEmail(req(), ctx("s"))).status).toBe(404);
  expect(f.send).not.toHaveBeenCalled();
  expect((await addLine({ ...line, actor, workOrderId: "z" })).ok).toBe(false);
  expect((await addLine({ ...line, actor, workOrderId: "free" })).ok).toBe(true);
  expect((await clockIn({ ...actor, workOrderId: "z", location: undefined })).ok).toBe(false);
  expect((await clockIn({ ...actor, workOrderId: "v", location: undefined })).ok).toBe(true);
  const data = new FormData();
  data.set("workOrderId", "w"); data.set("userId", "b1");
  await assignWorkOrder(data);
  expect((await prisma.workOrder.findUniqueOrThrow({ where: { id: "w" } })).assignedToId).toBe("t");
  if (actor.role === "MANAGER") await expect(listTeamAccess()).rejects.toThrow("/panel");
  else expect((await listTeamAccess()).map(m => m.id).sort()).toEqual(["a2","t","u"]);
});

it("el técnico solo ve lo asignado y la oficina conserva el control comercial", async () => {
  expect((await listWorkOrders("a", tech)).map(o => o.id)).toEqual(["w"]);
  expect((await countWorkOrders("a", tech)).pending).toBe(1);
  expect((await listClockableWorkOrders("a", tech)).map(o => o.id)).toEqual(["w"]);
  for (const id of ["v", "free", "z"]) {
    expect(await getWorkOrder("a", id, tech)).toBeNull();
    expect((await changeStatus(tech, id, "IN_PROGRESS")).ok).toBe(false);
    expect((await addAttachment(tech, id, file)).ok).toBe(false);
    expect((await clockIn({ ...tech, workOrderId: id, location: undefined })).ok).toBe(false);
  }
  expect((await changeStatus(tech, "w", "CANCELLED")).ok).toBe(false);
  expect((await quotePdf(req(), ctx("q"))).status).toBe(403);
  expect((await quoteEmail(req(), ctx("q"))).status).toBe(403);
  expect(f.render).not.toHaveBeenCalled();
  expect(f.send).not.toHaveBeenCalled();
  for (const action of [() => setClientStatus(new FormData()), () => costReport(),
    () => saveCost(new FormData()), () => assignWorkOrder(new FormData()), listTeamAccess]) {
    await expect(action()).rejects.toThrow("/panel");
  }
  expect((await clockIn({ ...tech, location: undefined })).ok).toBe(true);
});

it("la reasignación retira la ficha, albarán, fotos, líneas y escrituras pendientes", async () => {
  const input = { ...line, actor: tech, workOrderId: "w" };
  const saved = await addLine(input);
  if (!saved.ok || !saved.id) throw new Error("Falta la línea");
  expect(await addLine(input)).toEqual(saved);
  expect((await buildAlbaran({ companyId: "a", viewer: tech, workOrderId: "w" }))?.data.title).toBe("Trabajo T");
  const photo = await addAttachment(tech, "w", file);
  if (!photo.ok) throw new Error("Falta la foto");
  const id = photo.value.id;
  expect(await addAttachment(tech, "w", file)).toEqual(photo);
  expect((await download(req(), ctx(id))).headers.get("Cache-Control")).toContain("no-store");
  expect((await clockIn({ ...tech, workOrderId: "w", location: undefined })).ok).toBe(true);
  await prisma.workOrder.update({ where: { id: "w" }, data: { assignedToId: "u" } });
  expect(await getWorkOrder("a", "w", tech)).toBeNull();
  expect(await buildAlbaran({ companyId: "a", viewer: tech, workOrderId: "w" })).toBeNull();
  expect(await listLines("a", "w", tech)).toEqual([]);
  expect(await listAttachments(tech, "w")).toEqual([]);
  expect((await download(req(), ctx(id))).status).toBe(404);
  expect((await saveValues(tech, "w", {})).ok).toBe(false);
  expect((await removeLine({ actor: tech, workOrderId: "w", lineId: saved.id })).ok).toBe(false);
  expect((await addLine(input)).ok).toBe(false);
  expect((await deleteAttachment(tech, "w", id)).ok).toBe(false);
  expect((await listLines("a", "w", other))).toHaveLength(1);
  as(other);
  expect((await addAttachment(other, "w", file)).ok).toBe(false);
  expect((await addLine({ ...input, actor: other })).ok).toBe(false);
  expect((await download(req(), ctx(id))).status).toBe(200);
  expect((await deleteAttachment(other, "w", id)).ok).toBe(false);
  expect((await deleteAttachment(manager, "w", id)).ok).toBe(true);
  expect(await prisma.attachmentFile.count()).toBe(0);
  expect((await clockOut({ ...tech, location: undefined })).ok).toBe(true);
  const rows = await listPeriodEntries("a", tech, new Date(0), new Date(Date.now()+1000));
  expect(rows).toHaveLength(1);
  expect(rows[0].workOrderTitle).toBeNull();
});

it("preserva firmas y fotos al cerrar el parte, incluso para oficina", async () => {
  const photo = await addAttachment(tech, "w", file);
  const signature = await addAttachment(tech, "w", {
    ...file, kind: "SIGNATURE_CLIENT", operationId: "firma",
  });
  if (!photo.ok || !signature.ok) throw new Error("Faltan adjuntos de prueba");
  expect((await deleteAttachment(admin, "w", signature.value.id)).ok).toBe(false);
  await prisma.workOrder.update({ where: { id: "w" }, data: { status: "COMPLETED" } });
  expect((await deleteAttachment(admin, "w", photo.value.id)).ok).toBe(false);
  expect((await clockIn({ ...tech, workOrderId: "w", location: undefined })).ok).toBe(false);
  expect(await prisma.attachmentFile.count()).toBe(2);
});

it("rechaza datos de sesión incompletos y relaciones de distinta empresa", async () => {
  expect(() => workOrderScope("a", { ...tech, userId: "" })).toThrow();
  expect(() => workOrderScope("", tech)).toThrow();
  await prisma.workOrder.update({ where: { id: "w" }, data: { projectId: "r" } });
  await prisma.quote.update({ where: { id: "q" }, data: { projectId: "r" } });
  expect(await getWorkOrder("a", "w", admin)).toBeNull();
  expect(await getQuoteDetail("a", "q")).toBeNull();
  f.session.mockResolvedValue(null);
  expect((await quotePdf(req(), ctx("q"))).status).toBe(401);
  await expect(costReport()).rejects.toThrow("/login");
});
