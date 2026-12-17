import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import CompanyPage from "@/app/(app)/mas/empresa/page";
import { DocumentPreview } from "@/components/company/document-preview";
import { updateCompany } from "@/lib/company/actions";

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn().mockResolvedValue({ company: { id: "demo" } }),
  company: { findUniqueOrThrow: vi.fn(), update: vi.fn() },
}));
vi.mock("@/lib/auth/guards", () => ({ requireRole: mocks.requireRole }));
vi.mock("@/lib/db", () => ({ getPrisma: () => ({ company: mocks.company }) }));
vi.mock("@/lib/generated/prisma/client", () => ({ Role: { ADMIN: "ADMIN" } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("carga la identidad de la empresa de sesión solo para administración", async () => {
  mocks.company.findUniqueOrThrow.mockResolvedValue({ name: "Empresa Demo" });
  const html = renderToStaticMarkup(await CompanyPage());
  expect(mocks.requireRole).toHaveBeenCalledWith("ADMIN");
  expect(mocks.company.findUniqueOrThrow).toHaveBeenCalledWith({
    where: { id: "demo" },
    select: { name: true, cif: true, address: true, phone: true },
  });
  expect(html).toContain("Empresa Demo");
  expect(html).toContain("Vista previa");
  expect(mocks.company.update).not.toHaveBeenCalled();
});

it("omite líneas vacías y refleja los datos del emisor en la vista previa", () => {
  const company = { name: "Empresa Demo", address: "", phone: "", cif: "" };
  const blank = renderToStaticMarkup(createElement(DocumentPreview, { company }));
  expect(blank).toContain("Empresa Demo");
  expect(blank).not.toContain("CIF ");
  expect(blank).not.toContain("Tel. ");
  const full = renderToStaticMarkup(createElement(DocumentPreview, {
    company: { ...company, address: "Calle de ejemplo", phone: "600 000 000", cif: "B00000000" },
  }));
  expect(full).toContain("CIF B00000000");
  expect(full).toContain("Calle de ejemplo");
  expect(full).toContain("Tel. 600 000 000");
  expect(full).not.toContain("<form");
});

it("guarda los cuatro datos normalizados sin aceptar un id ajeno", async () => {
  const form = new FormData();
  form.set("companyId", "otra");
  form.set("name", "  Empresa Demo ");
  form.set("cif", "  B00000000 ");
  form.set("address", " ");
  form.set("phone", "600 000 000");
  expect(await updateCompany(null, form)).toEqual({ ok: true });
  expect(mocks.requireRole).toHaveBeenLastCalledWith("ADMIN");
  expect(mocks.company.update).toHaveBeenCalledWith({
    where: { id: "demo" },
    data: { name: "Empresa Demo", cif: "B00000000", address: null, phone: "600 000 000" },
  });
});
