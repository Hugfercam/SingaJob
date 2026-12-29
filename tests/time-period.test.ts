import { expect, it, vi } from "vitest";
import { startOfWeek, weekSummary } from "@/lib/time-tracking/period";
import { listPeriodEntries } from "@/lib/time-tracking/service";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ getPrisma: () => ({ timeEntry: { findMany } }) }));
vi.mock("@/lib/generated/prisma/client", () => ({ Role: { TECHNICIAN: "TECHNICIAN" } }));

const hour = 3600000;
const date = (day: number, time = 0) => new Date(2026, 11, day, time);
const now = date(17, 12);
const entry = (startedAt: Date, endedAt: Date | null, userId = "a") => ({ startedAt, endedAt, userId });

it("reparte una jornada nocturna y conserva la entrada real", () => {
  const summary = weekSummary([entry(date(16, 22), date(17, 3)), entry(date(17, 9), null)], now);
  expect(summary.days.map((d) => d.ms / hour)).toEqual([0, 0, 2, 6, 0, 0, 0]);
  expect(summary.weekMs).toBe(8 * hour);
  expect(summary.todayMs).toBe(6 * hour);
  expect(summary.present).toBe(1);
  expect(summary.rows[0]).toMatchObject({ startedAt: date(16, 22), todayMs: 3 * hour, fromEarlierDay: true });
});

it("cuenta desde el lunes incluso si la entrada fue el domingo", () => {
  expect(startOfWeek(date(20, 23))).toEqual(date(14));
  const result = weekSummary([entry(date(13, 23), null)], date(14, 2));
  expect(result).toMatchObject({ present: 1, weekMs: 2 * hour, todayMs: 2 * hour });
  expect(result.days.filter((d) => d.future)).toHaveLength(6);
});

it("distingue personas de fichajes e ignora cierres a medianoche en la lista de hoy", () => {
  const result = weekSummary([
    entry(date(16, 22), date(17)), entry(date(17, 6), date(17, 9)),
    entry(date(17, 10), null), entry(date(17, 11), null, "b"),
  ], now);
  expect(result).toMatchObject({ present: 2, todayMs: 6 * hour, weekMs: 8 * hour });
  expect(result.rows).toHaveLength(3);
  expect(weekSummary([], now)).toMatchObject({ present: 0, rows: [], todayMs: 0, weekMs: 0 });
});

it("limita el periodo a la empresa y las filas del técnico a su propio usuario", async () => {
  findMany.mockResolvedValue([]);
  for (const role of ["TECHNICIAN", "ADMIN", "MANAGER"] as const) {
    await listPeriodEntries("demo", { role, userId: "a" }, date(14), now);
    const query = findMany.mock.lastCall?.[0];
    expect(query.where).toEqual({
      companyId: "demo", user: { companyId: "demo" }, startedAt: { lte: now },
      OR: [{ endedAt: null }, { endedAt: { gt: date(14) } }],
      ...(role === "TECHNICIAN" ? { userId: "a" } : {}),
    });
    expect(query.select).not.toHaveProperty("startLatitude");
  }
});
