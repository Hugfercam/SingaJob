import { beforeEach, expect, it, vi } from "vitest";
import { projectBalance, priceShift } from "@/lib/costs/domain";
import { costTeam, costReport } from "@/lib/costs/queries";
import { saveCost } from "@/lib/costs/actions";

const db = vi.hoisted(() => ({
  role: vi.fn(),
  user: { findFirst: vi.fn(), findMany: vi.fn() },
  project: { findFirst: vi.fn(), findMany: vi.fn() },
  laborRate: { create: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
  projectExpense: { create: vi.fn(), updateMany: vi.fn() },
  projectCostPlan: { updateMany: vi.fn() },
  timeEntry: { count: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => db, isUniqueViolation: (e: { code: string }) => e.code === "P2002" }));
vi.mock("@/lib/auth/guards", () => ({ requireRole: db.role }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const shift = { userId: "u", startedAt: new Date("2025-03-01T23:30Z"), endedAt: new Date("2025-03-02T02:00Z") };
const rates = [{ validFrom: new Date("2025-03-03"), cents: 8000 },
  { validFrom: new Date("2025-03-02"), cents: 3000 }, { validFrom: new Date("2024-01-01"), cents: 2100 }];
const project = {
  clientId: "c", quotes: [{ clientId: "c", lines: [{ quantity: 2.5, unitPriceCents: 400000 }] }],
  costPlan: { labor: 8000, materials: 120000, subcontract: 0, other: 0 },
  expenses: [{ kind: "MATERIAL" as const, cents: 123456, voidedAt: null },
    { kind: "OTHER" as const, cents: 3000, voidedAt: new Date() }],
  workOrders: [{ clientId: "c", timeEntries: [shift] }],
};
const byUser = new Map([["u", rates]]);
it("usa el día de inicio en Madrid y excluye anulados e IVA", () => {
  expect(projectBalance(project, byUser)).toMatchObject({
    sales: 1000000, spent: 130956, balance: 869044, actual: { labor: 7500, other: 0 },
    difference: 2956, over: ["materials"], margin: 0.869044,
  });
  expect(priceShift(shift, rates.slice(0, 1)).state).toBe("missing");
  expect(priceShift({ ...shift, endedAt: shift.startedAt }, rates).state).toBe("invalid");
});
it("evita márgenes ficticios y admite pérdidas", () => {
  expect(projectBalance(project, new Map()).margin).toBeNull();
  expect(projectBalance({ ...project, quotes: [] }, byUser).balance).toBeNull();
  expect(projectBalance({ ...project, workOrders: [] }, byUser).margin).toBeNull();
  expect(projectBalance({ ...project, workOrders: [{ timeEntries: [shift, { ...shift, endedAt: null }] }] }, byUser).margin).toBeNull();
  expect(projectBalance({ ...project, expenses: [{ kind: "OTHER", cents: 1000000, voidedAt: null }] }, byUser).margin).toBe(-0.0075);
});

const id = "f83066bd-5232-48c6-803f-c36db07b4255";
const submit = (values: Record<string, string>) => {
  const f = new FormData();
  for (const [k,v] of Object.entries({ companyId: "otra", projectId: "p", id, op: "expense",
    spentOn: "2025-01-01", amount: "1.234,56", description: "Azulejos", kind: "MATERIAL", ...values })) f.set(k,v);
  return saveCost(f);
};
beforeEach(() => {
  vi.resetAllMocks();
  db.role.mockResolvedValue({ company: { id: "a" }, user: { id: "x" } });
  db.project.findFirst.mockResolvedValue({ id: "p" });
});
it("exige oficina antes de leer o escribir", async () => {
  db.role.mockRejectedValue(new Error("denegado"));
  for (const fn of [costTeam, costReport, () => submit({})]) await expect(fn()).rejects.toThrow("denegado");
  expect(db.role).toHaveBeenCalledWith("ADMIN", "MANAGER");
  expect(db.project.findMany).not.toHaveBeenCalled();
  expect(db.projectExpense.create).not.toHaveBeenCalled();
});
it("limita consultas por empresa y descarta documentos de otro cliente", async () => {
  db.project.findMany.mockResolvedValue([{ ...project, quotes: [...project.quotes, { ...project.quotes[0], clientId: "b" }] }]);
  db.laborRate.findMany.mockResolvedValue([]);
  const { rows } = await costReport("p");
  expect(rows[0].sales).toBe(1000000);
  expect(db.project.findMany.mock.calls[0][0]).toMatchObject({
    where: { companyId: "a", id: "p" }, select: { quotes: { where: { status: "ACCEPTED", companyId: "a" } },
      expenses: { where: { companyId: "a" } }, workOrders: { where: { companyId: "a" } } },
  });
});
it("guarda con actor de sesión, controla repeticiones y anula una única vez", async () => {
  expect(await submit({})).toEqual({ ok: true });
  expect(db.projectExpense.create.mock.calls[0][0].data).toMatchObject({ companyId: "a", createdBy: "x", cents: 123456, id });
  db.projectExpense.create.mockRejectedValueOnce({ code: "P2002" });
  expect((await submit({})).error).toMatch(/ya existe/);
  expect((await submit({ op: "void" })).error).toBeTruthy();
  expect(db.projectExpense.updateMany).not.toHaveBeenCalled();
  db.projectExpense.updateMany.mockResolvedValue({ count: 1 });
  expect(await submit({ op: "void", confirm: "yes" })).toEqual({ ok: true });
  expect(db.projectExpense.updateMany.mock.calls[0][0]).toMatchObject({
    where: { companyId: "a", projectId: "p", id, voidedAt: null }, data: { voidedBy: "x" },
  });
});
it("rechaza datos erróneos y obras o personas ajenas", async () => {
  for (const amount of ["-1", "0", "1.2,3", "21474836,48"]) expect((await submit({ amount })).error).toBeTruthy();
  expect((await submit({ spentOn: "2025-02-29" })).error).toBeTruthy();
  db.project.findFirst.mockResolvedValue(null);
  expect((await submit({})).error).toBeTruthy();
  expect((await submit({ op: "rate", userId: "ajeno", validFrom: "2025-01-01" })).error).toBeTruthy();
  expect(db.projectExpense.create).not.toHaveBeenCalled();
  expect(db.laborRate.create).not.toHaveBeenCalled();
});
it("detecta cambios concurrentes en la previsión y el historial", async () => {
  db.projectCostPlan.updateMany.mockResolvedValue({ count: 0 });
  expect((await submit({ op: "plan", version: "2", labor: "0", materials: "1", other: "0", subcontract: "0" })).error).toMatch(/cambiado/);
  db.user.findFirst.mockResolvedValue({ id: "u" });
  db.laborRate.updateMany.mockResolvedValue({ count: 0 });
  expect((await submit({ op: "rate", userId: "u", validFrom: "2025-01-01", previous: "1000" })).error).toMatch(/cambiado/);
});
