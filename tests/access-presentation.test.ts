import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import HomePage from "@/app/(app)/panel/page";
import InvitationPage from "@/app/invitacion/[token]/page";
import ResetPage from "@/app/recuperar/[token]/page";
import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";
import { createElement } from "react";

const data = vi.hoisted(() => ({
  role: "ADMIN",
  clients: 0,
  hasOrders: false,
  validLink: false,
}));

vi.mock("@/lib/auth/guards", () => ({
  requireSession: () => ({ user: { name: "Demo", role: data.role }, company: { id: "demo" } }),
}));
vi.mock("@/lib/clients/queries", () => ({
  countClientsAndProjects: () => ({ clients: data.clients, projects: 0 }),
}));
vi.mock("@/lib/work-orders/queries", () => ({
  countWorkOrders: () => ({ pending: 0, inProgress: 0, completed: 0 }),
  listWorkOrders: () => data.hasOrders ? [{ id: "demo", status: "PENDING" }] : [],
}));
vi.mock("@/lib/dashboard/queries", () => ({
  getTeamSummary: () => ({ active: 3, clockedIn: 2 }),
  getAttention: () => [],
  getWeeklyActivity: () => ({ currentTotal: 0 }),
}));
vi.mock("@/components/dashboard/weekly-chart", () => ({ WeeklyChart: () => null }));
vi.mock("@/lib/invitations/queries", () => ({
  findInvitationByToken: () => data.validLink
    ? { status: "pending", role: "TECHNICIAN", companyName: "Empresa demo", email: "demo@example.test" }
    : null,
}));
vi.mock("@/lib/db", () => ({
  getPrisma: () => ({
    passwordReset: { findUnique: () => ({ usedAt: data.validLink ? null : new Date(), expiresAt: new Date(Date.now() + 60000) }) },
  }),
}));
vi.mock("@/lib/invitations/actions", () => ({ acceptInvitation: vi.fn() }));
vi.mock("@/lib/auth/reset-actions", () => ({ setNewPassword: vi.fn() }));
vi.mock("@/lib/auth/actions", () => ({ login: vi.fn(), registerCompany: vi.fn() }));

describe("Código de acceso", () => {
  it.each([true, false])("registro y acceso inicial con beta privada=%s", (betaRequired) => {
    const registration = renderToStaticMarkup(createElement(RegisterForm, { betaRequired }));
    const login = renderToStaticMarkup(createElement(LoginForm, { betaRequired }));
    expect(registration.includes('name="betaCode"')).toBe(betaRequired);
    expect(login).not.toContain('name="betaCode"');
  });
});

describe("Bienvenida en el panel", () => {
  it.each([
    ["ADMIN", 0, false, "/clientes/nuevo"],
    ["MANAGER", 1, false, "/partes/nuevo"],
    ["ADMIN", 1, true, null],
    ["TECHNICIAN", 0, false, null],
  ] as const)("orienta a %s con %i clientes y partes=%s", async (role, clients, hasOrders, href) => {
    Object.assign(data, { role, clients, hasOrders });
    const html = renderToStaticMarkup(await HomePage());
    expect(html.includes("Primeros pasos")).toBe(Boolean(href));
    expect(html.includes("2 en jornada")).toBe(role !== "TECHNICIAN");
    expect(html.includes("Nuevo parte")).toBe(role !== "TECHNICIAN" && hasOrders);
    expect(html).toContain('href="/partes?estado=IN_PROGRESS"');
    if (href) expect(html).toContain(`href="${href}"`);
  });
});

describe("Enlaces de acceso", () => {
  it.each([true, false])("muestra los formularios solo con enlace válido=%s", async (valid) => {
    data.validLink = valid;
    const params = Promise.resolve({ token: "ejemplo" });
    const invite = renderToStaticMarkup(await InvitationPage({ params }));
    const reset = renderToStaticMarkup(await ResetPage({ params }));
    expect(invite.includes("Aceptar invitación y entrar")).toBe(valid);
    expect(reset.includes("Cambiar contraseña")).toBe(valid);
    if (!valid) {
      expect(invite).toContain("Invitación no válida");
      expect(reset).toContain("Pedir un enlace nuevo");
    }
  });
});
