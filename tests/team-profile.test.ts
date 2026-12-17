import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import { WorkOrderForm } from "@/components/work-orders/work-order-form";
import { getTeamBoard, getTeamMember } from "@/lib/team/queries";

const db = vi.hoisted(() => ({
  user: { findFirst: vi.fn(), findMany: vi.fn() },
  workOrder: { findMany: vi.fn(), count: vi.fn(), groupBy: vi.fn() },
  timeEntry: { findMany: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => db }));
vi.mock("@/lib/work-orders/actions", () => ({ createWorkOrder: vi.fn() }));

const now = new Date(2026, 11, 14, 2);
const monday = new Date(2026, 11, 14);
const sunday = new Date(2026, 11, 13, 23);
const user = { id: "a", name: "Demo", role: "TECHNICIAN" };

beforeEach(() => {
  vi.resetAllMocks();
  db.user.findFirst.mockResolvedValue(user);
  db.workOrder.findMany.mockResolvedValue([]);
  db.workOrder.count.mockResolvedValue(0);
  db.timeEntry.findMany.mockResolvedValue([]);
});

it("rechaza fichas ajenas o inactivas antes de consultar trabajos y jornadas", async () => {
  db.user.findFirst.mockResolvedValue(null);
  expect(await getTeamMember("empresa", "a", now)).toBeNull();
  expect(db.user.findFirst.mock.calls[0][0].where).toEqual({ companyId: "empresa", id: "a", active: true });
  expect(db.workOrder.findMany).not.toHaveBeenCalled();
  expect(db.timeEntry.findMany).not.toHaveBeenCalled();
});

it("mantiene la entrada del domingo y suma solo las horas del lunes en tablero y ficha", async () => {
  db.user.findMany.mockResolvedValue([user]);
  db.workOrder.groupBy.mockResolvedValue([]);
  db.timeEntry.findMany.mockResolvedValue([{ userId: "a", startedAt: sunday, endedAt: null }]);
  const board = await getTeamBoard("empresa", now);
  const member = await getTeamMember("empresa", "a", now);
  const expected = { clockedInSince: sunday, hoursThisWeekMs: 7200000 };
  expect(member).toMatchObject(expected);
  expect(board.members[0]).toMatchObject(expected);
  expect(board.summary.clockedIn).toBe(1);
  expect(db.timeEntry.findMany.mock.calls[1][0].where).toMatchObject({
    companyId: "empresa", userId: "a", startedAt: { lte: now },
    OR: [{ endedAt: null }, { endedAt: { gt: monday } }],
  });
});

it("separa el recuento semanal de la actividad reciente y filtra por empresa y persona", async () => {
  db.workOrder.count.mockResolvedValue(11);
  db.timeEntry.findMany.mockResolvedValue([{ startedAt: sunday, endedAt: new Date(2026, 11, 14, 1) }]);
  const member = await getTeamMember("empresa", "a", now);
  expect(member).toMatchObject({ completedThisWeek: 11, hoursThisWeekMs: 3600000, clockedInSince: null });
  for (const [query] of db.workOrder.findMany.mock.calls) {
    expect(query.where).toMatchObject({ companyId: "empresa", assignedToId: "a" });
  }
  expect(db.workOrder.findMany.mock.calls[1][0].take).toBe(8);
  expect(db.workOrder.count.mock.calls[0][0].where).toEqual({
    companyId: "empresa", assignedToId: "a", status: "COMPLETED", completedAt: { gte: monday, lte: now },
  });
});

it("incluye abiertos sin asignar aunque sean más de veinte", async () => {
  db.user.findMany.mockResolvedValue([user]);
  db.workOrder.groupBy.mockResolvedValue([]);
  db.workOrder.findMany.mockResolvedValueOnce([{ assignedToId: "a" }])
    .mockResolvedValueOnce(Array.from({ length: 22 }, () => ({ client: { name: "Demo" } })));
  const board = await getTeamBoard("empresa", now);
  expect(board.summary).toMatchObject({ unassignedCount: 22, openWorkOrders: 23 });
  const unassigned = db.workOrder.findMany.mock.calls[1][0];
  expect(unassigned.take).toBeUndefined();
  expect(unassigned.where).toEqual({
    companyId: "empresa", assignedToId: null, status: { in: ["PENDING", "IN_PROGRESS"] },
  });
});

it("preselecciona al responsable solo si figura entre las personas asignables", () => {
  const render = (initialAssigneeId: string) => renderToStaticMarkup(createElement(WorkOrderForm, {
    initialAssigneeId, users: [user], clients: [], templates: [], projects: [],
  }));
  expect(render("a")).toContain('value="a" selected');
  expect(render("otro")).not.toContain('value="a" selected');
});
