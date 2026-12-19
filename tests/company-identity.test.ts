import sharp from "sharp";
import { inkOn, logoLimit } from "@/lib/company/brand";
import { optimizeLogo } from "@/lib/company/logo";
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
    select: { name: true, cif: true, address: true, phone: true,
      commercial: { select: { validityDays: true, payment: true, warranty: true, thanks: true, footer: true } },
      brand: { select: { primary: true, secondary: true, logo: true, useInApp: true } } },
  });
  expect(html).toContain("Empresa Demo");
  expect(html).toContain("Identidad corporativa");
  expect(html).toContain("Vista previa");
  expect(html).toContain("1 de 4 datos completos");
  expect(html).toContain("Añadir CIF");
  expect(html).toContain("/mas/empresa/geolocalizacion");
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

it("presenta los cuatro datos completos sin sugerir más campos", async () => {
  mocks.company.findUniqueOrThrow.mockResolvedValue({
    name: "Empresa Demo", cif: "B00000000", phone: "600 000 000", address: "Calle de ejemplo",
  });
  const html = renderToStaticMarkup(await CompanyPage());
  expect(html).toContain("4 de 4 datos completos");
  expect(html).not.toContain("Añadir");
  expect(html).toContain("Documentos");
  expect(html).toContain("Sin cambios pendientes");
});

it("distingue la edición sin guardar en la vista de documentos", () => {
  const company = { name: "Empresa Demo", address: "", phone: "", cif: "" };
  const html = renderToStaticMarkup(createElement(DocumentPreview, { company, dirty: true }));
  expect(html).toContain("Sin guardar");
  expect(html).toContain("Empresa Demo");
});

function brandForm() {
  const form = new FormData();
  form.set("name", "Empresa Demo");
  form.set("companyId", "otra");
  form.set("brand", "yes");
  form.set("primary", "#abc123");
  form.set("secondary", "#123456");
  return form;
}

it("vincula la marca al administrador de sesión y conserva el logo si solo cambian colores", async () => {
  const form = brandForm();
  await updateCompany(null, form);
  expect(mocks.requireRole).toHaveBeenLastCalledWith("ADMIN");
  const mutation = mocks.company.update.mock.lastCall![0];
  expect(mutation.where).toEqual({ id: "demo" });
  expect(mutation.data.brand.upsert.update).toEqual({ primary: "#ABC123", secondary: "#123456" });
  expect(mutation.data.brand.upsert.create).toEqual(mutation.data.brand.upsert.update);
  form.set("removeLogo", "yes");
  expect(await updateCompany(null, form)).toEqual({ ok: true, logo: null });
  expect(mocks.company.update.mock.lastCall![0].data.brand.upsert.update.logo).toBeNull();
});

it("rechaza colores inválidos, archivos falsos, truncados o excesivos sin guardar datos parciales", async () => {
  const form = brandForm();
  const before = mocks.company.update.mock.calls.length;
  form.set("primary", "red");
  expect(await updateCompany(null, form)).toHaveProperty("error");
  form.set("primary", "#FFFFFF");
  for (const file of [
    new File(["<svg/>"], "logo.png", { type: "image/png" }),
    new File([Uint8Array.of(255, 216, 255)], "logo.jpg", { type: "image/jpeg" }),
    new File([new Uint8Array(logoLimit + 1)], "logo.png", { type: "image/png" }),
  ]) {
    form.set("logo", file);
    expect(await updateCompany(null, form)).toHaveProperty("error");
  }
  expect(mocks.company.update).toHaveBeenCalledTimes(before);
});

it.each(["png", "jpeg", "webp"] as const)("normaliza %s sin metadatos y respeta proporciones", async format => {
  const bytes = await sharp({ create: { width: 1200, height: 600, channels: 4, background: "#ffffff00" } })
    .withMetadata().toFormat(format).toBuffer();
  const file = new File([Uint8Array.from(bytes)], "logo." + format, { type: "image/" + format });
  const form = brandForm();
  form.set("logo", file);
  const result = await updateCompany(null, form);
  const logo = mocks.company.update.mock.lastCall![0].data.brand.upsert.update.logo;
  const meta = await sharp(logo).metadata();
  expect(meta).toMatchObject({ format: "png", width: 640, height: 320 });
  expect(meta.exif).toBeUndefined();
  if (format !== "jpeg") expect(meta.hasAlpha).toBe(true);
  expect(result).toEqual({ ok: true, logo: "data:image/png;base64," + Buffer.from(logo).toString("base64") });
  expect(await optimizeLogo(new File([Uint8Array.from(bytes)], "otro", {type:"image/svg+xml"}))).toBeNull();
});

it("aplica colores legibles y carga la marca guardada en la vista previa", async () => {
  expect(inkOn("#FFFFFF")).toBe("#000000");
  expect(inkOn("#002C69")).toBe("#FFFFFF");
  mocks.company.findUniqueOrThrow.mockResolvedValue({
    name: "Empresa Demo", brand: { primary: "#123456", secondary: "#ABC123", logo: Uint8Array.of(1,2,3) },
  });
  const html = renderToStaticMarkup(await CompanyPage());
  expect(html).toContain("data:image/png;base64,AQID");
  expect(html).toContain("background-color:#123456");
  expect(html).toContain("border-color:#ABC123");
  expect(html).toContain("Restaurar colores de SignaJob");
});

it.each(["company", "signajob"])("cambia a %s solo en la empresa administrada sin tocar logo ni colores", async appearance => {
  const form = new FormData();
  form.set("name", "Empresa Demo");
  form.set("companyId", "otra");
  form.set("appearance", appearance);
  expect(await updateCompany(null, form)).toEqual({ ok: true });
  expect(mocks.requireRole).toHaveBeenLastCalledWith("ADMIN");
  const mutation = mocks.company.update.mock.lastCall![0];
  expect(mutation.where).toEqual({ id: "demo" });
  expect(mutation.data.brand).toEqual({ update: { useInApp: appearance === "company" } });
});

it("valida la apariencia antes de guardar la primera marca", async () => {
  const form = brandForm();
  const before = mocks.company.update.mock.calls.length;
  form.set("appearance", "otro");
  expect(await updateCompany(null, form)).toHaveProperty("error");
  expect(mocks.company.update).toHaveBeenCalledTimes(before);
  form.set("appearance", "company");
  await updateCompany(null, form);
  const { create, update } = mocks.company.update.mock.lastCall![0].data.brand.upsert;
  expect(create.useInApp).toBe(true);
  expect(update).toEqual(create);
});
