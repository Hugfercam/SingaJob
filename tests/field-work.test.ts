import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import WorkOrdersPage from "@/app/(app)/partes/page";

const data = vi.hoisted(() => ({ role: "TECHNICIAN", list: vi.fn() }));
vi.mock("@/lib/auth/guards", () => ({
  requireSession: () => ({ company: { id: "demo" }, user: { id: "tech", role: data.role } }),
}));
vi.mock("@/lib/work-orders/queries", () => ({
  listWorkOrders: data.list,
  countWorkOrders: () => ({ pending: 1, inProgress: 1, completed: 0, cancelled: 0 }),
}));

const current = { id: "active", title: "Caldera", status: "IN_PROGRESS", clientName: "Demo" };
const pending = { ...current, id: "next", title: "Radiador", status: "PENDING" };

async function render(estado?: string) {
  return renderToStaticMarkup(await WorkOrdersPage({ searchParams: Promise.resolve({ estado }) }));
}

beforeEach(() => {
  data.role = "TECHNICIAN";
  data.list.mockReset().mockResolvedValue([pending, current]);
});

it("destaca una sola vez el trabajo en curso antes de los pendientes", async () => {
  const html = await render();
  expect(html).toContain("Continuar trabajo");
  expect(html.match(/href="\/partes\/active"/g)).toHaveLength(1);
  expect(html.indexOf("Caldera")).toBeLessThan(html.indexOf("Radiador"));
  expect(html).not.toContain("Nuevo parte");
});

it("mantiene el ámbito del técnico si el trabajo en curso queda fuera de los primeros resultados", async () => {
  data.list.mockResolvedValueOnce([pending]).mockResolvedValueOnce([current]);
  expect(await render()).toContain("Caldera");
  expect(data.list).toHaveBeenLastCalledWith("demo", { userId: "tech", role: "TECHNICIAN" }, "IN_PROGRESS");
});

it("respeta el filtro y no mezcla otros trabajos", async () => {
  data.list.mockResolvedValueOnce([pending]);
  expect(await render("PENDING")).not.toContain("Caldera");
  expect(data.list).toHaveBeenCalledTimes(1);
});

it.each(["MANAGER", "ADMIN"])("conserva el alta y el listado de oficina para %s", async role => {
  data.role = role;
  const html = await render();
  expect(html).toContain("Nuevo parte");
  expect(html).not.toContain("Continuar trabajo");
  expect(html).toContain("Caldera");
});
