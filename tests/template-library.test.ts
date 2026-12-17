import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { TemplateEditor } from "@/components/templates/template-editor";
import { WorkOrderControls } from "@/components/work-orders/work-order-fields";
import { WorkOrderForm } from "@/components/work-orders/work-order-form";
import { saveTemplate } from "@/lib/templates/actions";
import { listTemplates } from "@/lib/templates/queries";
import { FIELD_TYPES, type FieldDefinition } from "@/lib/work-orders/fields";

const db = vi.hoisted(() => ({ template: { findMany: vi.fn(), updateMany: vi.fn() } }));
vi.mock("@/lib/db", () => ({ getPrisma: () => db }));
vi.mock("@/lib/auth/guards", () => ({ requireRole: () => ({ company: { id: "demo" } }) }));
vi.mock("@/lib/generated/prisma/client", () => ({ Role: { ADMIN: "ADMIN", MANAGER: "MANAGER" } }));
vi.mock("@/lib/work-orders/actions", () => ({ createWorkOrder: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const fields: FieldDefinition[] = FIELD_TYPES.map((type) => ({
  id: type, type, label: "Campo " + type, required: true,
  ...(["SELECT", "CHECKLIST"].includes(type) ? { options: ["A", "B"] } : {}),
}));

it("la biblioteca solo carga plantillas activas de la empresa y usa campos normalizados", async () => {
  db.template.findMany.mockResolvedValue([{ id: "1", fields: [...fields, { id: "mal" }] }]);
  const result = await listTemplates("demo");
  expect(db.template.findMany.mock.calls[0][0].where).toEqual({ companyId: "demo", archived: false });
  expect(result[0]).toMatchObject({ fieldCount: fields.length, fields });
});

it("muestra los siete controles del parte fuera del formulario de guardado", () => {
  const editor = renderToStaticMarkup(createElement(TemplateEditor, {
    initialName: "Prueba", initialDescription: "", initialFields: fields,
  }));
  const [form, preview] = editor.split("</form>");
  expect(form).not.toContain('name="field_');
  expect(preview).not.toContain("<form");
  const controls = renderToStaticMarkup(createElement(WorkOrderControls, {
    fields, values: {}, readOnly: false,
  }));
  for (const field of fields) {
    const name = 'name="field_' + field.id + '"';
    expect(preview).toContain(name);
    expect(controls).toContain(name);
  }
});

it("rechaza el guardado parcial de campos u opciones sin escribir en la base", async () => {
  for (const invalid of [
    { ...fields[0], id: "blank", label: " " },
    { ...fields[0], id: "select", type: "SELECT", options: ["Una", "x".repeat(81)] },
    { ...fields[0], id: "check", type: "CHECKLIST", options: ["Una", "Una"] },
  ]) {
    const form = new FormData();
    form.set("templateId", "1");
    form.set("name", "Prueba");
    form.set("fields", JSON.stringify([...fields, invalid]));
    expect(await saveTemplate(null, form)).toHaveProperty("error");
  }
  expect(db.template.updateMany).not.toHaveBeenCalled();
});

it("solo preselecciona la plantilla si está en la biblioteca disponible", () => {
  const render = (initialTemplateId: string) => renderToStaticMarkup(createElement(WorkOrderForm, {
    initialTemplateId, clients: [], projects: [], users: [], templates: [{ id: "modelo", name: "Prueba" }],
  }));
  expect(render("modelo")).toContain('value="modelo" selected');
  expect(render("ajena")).not.toContain('value="modelo" selected');
});
