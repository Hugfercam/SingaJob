import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

it("aísla tarifas, previsiones y gastos y evita duplicados en PostgreSQL", async () => {
  const db = new PGlite("memory://");
  try {
    for (const dir of readdirSync("prisma/migrations").filter(d => /^\d/.test(d)).sort()) {
      await db.exec(readFileSync(`prisma/migrations/${dir}/migration.sql`, "utf8"));
    }
    await db.exec(`
      INSERT INTO companies (id,name,"updatedAt") VALUES ('a','A',now()), ('b','B',now());
      INSERT INTO users (id,name,"companyId",email,"passwordHash","updatedAt")
        VALUES ('u','U','a','u@example.invalid','test',now());
      INSERT INTO clients (id,name,"companyId","updatedAt") VALUES ('c','C','a',now());
      INSERT INTO projects (id,name,"companyId","clientId","updatedAt") VALUES ('p','P','a','c',now());
    `);
    const rate = (company: string) => db.query(`INSERT INTO labor_rates ("companyId","userId","validFrom",cents)
      VALUES ($1,'u',current_date,1000)`, [company]);
    await rate("a");
    await expect(rate("a")).rejects.toMatchObject({ code: "23505" });
    await expect(rate("b")).rejects.toMatchObject({ code: "23503" });
    const plan = (company: string) => db.query(`INSERT INTO project_cost_plans ("companyId","projectId",labor,materials,subcontract,other)
      VALUES ($1,'p',1,2,3,4)`, [company]);
    await plan("a");
    await expect(plan("b")).rejects.toMatchObject({ code: "23503" });
    const expense = (company: string) => db.query(`INSERT INTO project_expenses
      (id,"companyId","projectId",kind,description,cents,"spentOn","createdBy")
      VALUES ('f83066bd-5232-48c6-803f-c36db07b4255',$1,'p','OTHER','Otros',100,current_date,'u')`, [company]);
    await expect(expense("b")).rejects.toMatchObject({ code: "23503" });
    await expense("a");
    await expect(expense("a")).rejects.toMatchObject({ code: "23505" });
    await expect(db.exec('UPDATE project_expenses SET "voidedAt"=now()')).rejects.toMatchObject({ code: "23514" });
  } finally {
    await db.close();
  }
}, 30000);
