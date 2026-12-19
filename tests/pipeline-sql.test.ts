import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

it("aplica las migraciones y protege las relaciones entre empresa, cliente y presupuesto", async () => {
  const db = new PGlite("memory://");
  try {
    for (const dir of readdirSync("prisma/migrations").filter(d => /^\d/.test(d)).sort()) {
      await db.exec(readFileSync(`prisma/migrations/${dir}/migration.sql`, "utf8"));
    }
    await db.exec(`
      INSERT INTO companies (id,name,"updatedAt") VALUES ('a','A',now()), ('b','B',now());
      INSERT INTO clients (id,name,"companyId","updatedAt") VALUES
        ('c','C','a',now()), ('d','D','a',now()), ('e','E','b',now());
      INSERT INTO quotes (id,"companyId","clientId",number,title,"updatedAt")
        VALUES ('q','a','c','001','Prueba',now());
    `);
    const insert = (client: string, quote: string | null) => db.query(`
      INSERT INTO opportunities (id,"companyId","clientId","quoteId",title,"updatedAt")
      VALUES (gen_random_uuid(),'a',$1,$2,'Reforma',now())`, [client, quote]);
    await insert("c", null);
    await insert("c", null);
    await insert("c", "q");
    await expect(insert("c", "q")).rejects.toMatchObject({ code: "23505" });
    await expect(insert("d", "q")).rejects.toMatchObject({ code: "23503" });
    await expect(insert("e", null)).rejects.toMatchObject({ code: "23503" });
    const note = (company: string, client: string, quote: string | null) => db.query(`
      INSERT INTO client_notes (id,"companyId","clientId","quoteId",body)
      VALUES (gen_random_uuid()::text,$1,$2,$3,'Contacto')`, [company, client, quote]);
    await note("a", "c", null);
    await note("a", "c", "q");
    await expect(note("a", "d", "q")).rejects.toMatchObject({ code: "23503" });
    await expect(note("b", "e", "q")).rejects.toMatchObject({ code: "23503" });
    expect((await db.query("SELECT stage, version FROM opportunities")).rows).toEqual(
      Array(3).fill({ stage: "POTENTIAL", version: 0 }),
    );
  } finally {
    await db.close();
  }
}, 30000);
