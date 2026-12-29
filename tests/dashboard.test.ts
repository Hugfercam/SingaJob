import { afterEach, expect, it, vi } from "vitest";
import { getTeamSummary, getWeeklyActivity } from "@/lib/dashboard/queries";
import { listWorkOrders } from "@/lib/work-orders/queries";

const db = vi.hoisted(() => ({
  workOrder: { findMany: vi.fn() },
  user: { count: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => db }));

const viewer = { role: "TECHNICIAN", userId: "tecnico" } as const;

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

it("limita los últimos partes al técnico y ordena por fecha sin cambiar el listado general", async () => {
  db.workOrder.findMany.mockResolvedValue([]);
  await listWorkOrders("demo", viewer, undefined, "recent");
  await listWorkOrders("demo", viewer, "PENDING");
  expect(db.workOrder.findMany).toHaveBeenNthCalledWith(1, expect.objectContaining({
    where: expect.objectContaining({ companyId: "demo", assignedToId: "tecnico", client: { companyId: "demo" } }),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 3,
  }));
  expect(db.workOrder.findMany).toHaveBeenNthCalledWith(2, expect.objectContaining({
    where: expect.objectContaining({ companyId: "demo", assignedToId: "tecnico", status: "PENDING" }),
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  }));
});

it("cuenta personas activas y jornadas abiertas de la misma empresa", async () => {
  db.user.count.mockResolvedValueOnce(5).mockResolvedValueOnce(3);
  expect(await getTeamSummary("demo")).toEqual({ active: 5, clockedIn: 3 });
  expect(db.user.count).toHaveBeenCalledWith({
    where: { companyId: "demo", active: true, timeEntries: { some: { companyId: "demo", endedAt: null } } },
  });
});

it("agrupa por día local a ambos lados de medianoche y del cambio de hora", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 31, 16));
  db.workOrder.findMany.mockResolvedValue([
    { completedAt: new Date(2026, 2, 24, 23, 59) },
    { completedAt: new Date(2026, 2, 25, 0, 0) },
    { completedAt: new Date(2026, 2, 30, 23, 59) },
    { completedAt: new Date(2026, 2, 31, 0, 0) },
  ]);
  const result = await getWeeklyActivity("demo", viewer);
  expect(result.days[0]).toMatchObject({ iso: "2026-03-25", current: 1 });
  expect(result.days[5]).toMatchObject({ iso: "2026-03-30", current: 1 });
  expect(result.days[6]).toMatchObject({ iso: "2026-03-31", current: 1, previous: 1 });
  expect(result).toMatchObject({ currentTotal: 3, previousTotal: 1, delta: 2 });
});
