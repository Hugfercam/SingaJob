import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import MorePage from "@/app/(app)/mas/page";
import { Nav } from "@/components/shell/nav";

const state = vi.hoisted(() => ({ path: "/panel", role: "ADMIN" }));
vi.mock("next/navigation", () => ({ usePathname: () => state.path }));
vi.mock("@/lib/auth/guards", () => ({
  requireSession: () => ({ user: { role: state.role, name: "Demo" } }),
}));
vi.mock("@/lib/auth/actions", () => ({ logout: vi.fn() }));

function menus(path: string, isOffice = true) {
  state.path = path;
  const html = renderToStaticMarkup(createElement(Nav, { isOffice }));
  return Array.from(html.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/g), ([, nav]) =>
    Array.from(nav.matchAll(/<a\b([^>]*)>/g), ([, attrs]) => ({
      href: attrs.match(/href="([^"]+)"/)?.[1],
      active: attrs.includes('aria-current="page"'),
    })),
  );
}

it.each([
  ["/clientes/demo/editar", "/clientes", "/clientes"],
  ["/partes/nuevo", "/partes", "/partes"],
  ["/presupuestos/demo", "/mas", "/presupuestos"],
  ["/plantillas/nueva", "/mas", "/plantillas"],
  ["/equipo", "/mas", "/equipo"],
  ["/mas/empresa", "/mas", "/mas"],
])("marca un único destino para %s", (path, mobile, desktop) => {
  const [bottom, sidebar] = menus(path);
  expect(bottom.map(i => i.href)).toEqual(["/panel", "/partes", "/jornada", "/clientes", "/mas"]);
  expect(bottom.filter(i => i.active).map(i => i.href)).toEqual([mobile]);
  expect(sidebar.filter(i => i.active).map(i => i.href)).toEqual([desktop]);
});

it("mantiene los tres accesos de campo", () => {
  for (const menu of menus("/partes/demo", false)) {
    expect(menu.map(i => i.href)).toEqual(["/partes", "/jornada", "/mas"]);
    expect(menu[0].active).toBe(true);
  }
});

it.each(["ADMIN", "MANAGER", "TECHNICIAN"])("Más respeta los destinos de %s", async role => {
  state.role = role;
  const html = renderToStaticMarkup(await MorePage());
  expect(html).toContain("Avisos en este dispositivo");
  expect(html).toContain("Mis notificaciones");
  expect(html).toContain("Añadir a pantalla de inicio");
  expect(html.indexOf("Añadir a pantalla de inicio")).toBeLessThan(html.indexOf("Mis notificaciones"));
  expect(html.includes('href="/mas/empresa"')).toBe(role === "ADMIN");
  for (const href of ["/presupuestos", "/equipo", "/plantillas", "/mas/rentabilidad"]) {
    expect(html.includes(`href="${href}"`)).toBe(role !== "TECHNICIAN");
  }
});
