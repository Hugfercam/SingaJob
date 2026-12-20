import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

it("cada propuesta tiene un único destino y las referencias de partes respetan los límites", async () => {
  const db = new PGlite("memory://");
  try {
    for (const dir of readdirSync("prisma/migrations").filter(d => /^\d/.test(d)).sort()) {
      await db.exec(readFileSync(`prisma/migrations/${dir}/migration.sql`, "utf8"));
    }
    await db.exec(`
      INSERT INTO companies (id,name,"updatedAt") VALUES ('a','A',now());
      INSERT INTO clients (id,name,"companyId","updatedAt") VALUES ('c','C','a',now());
      INSERT INTO projects (id,name,"companyId","clientId","updatedAt") VALUES ('p','P','a','c',now());
      INSERT INTO work_orders (id,title,"companyId","clientId","updatedAt") VALUES ('w','W','a','c',now());
    `);
    const propose = (project: string | null, order: string | null) => db.query(`
      INSERT INTO site_proposals (id,"projectId","workOrderId",latitude,longitude,"radiusMeters")
      VALUES (gen_random_uuid()::text,$1,$2,40,-3,100)`, [project, order]);
    await expect(propose(null, null)).rejects.toMatchObject({ code: "23514" });
    await expect(propose("p", "w")).rejects.toMatchObject({ code: "23514" });
    await propose("p", null);
    await propose(null, "w");
    await expect(propose(null, "w")).rejects.toMatchObject({ code: "23505" });
    const setRadius = (radius: number) => db.query(`
      INSERT INTO work_order_references ("workOrderId",latitude,longitude,"radiusMeters","validatedAt")
      VALUES ('w',40,-3,$1,now())`, [radius]);
    await expect(setRadius(0)).rejects.toMatchObject({ code: "23514" });
    await setRadius(100);
  } finally { await db.close(); }
}, 30000);
