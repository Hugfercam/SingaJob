import { describe, expect, it } from "vitest";

import {
  parseFieldDefinitions,
  validateValues,
  type FieldDefinition,
} from "@/lib/work-orders/fields";
import { checklistItems, checklistProgress } from "@/lib/work-orders/format";

const checklist: FieldDefinition = {
  id: "f_check",
  type: "CHECKLIST",
  label: "Remates",
  required: true,
  requireAll: true,
  options: ["Juntas selladas", "Desagüe probado", "Silicona aplicada"],
};

describe("parseFieldDefinitions con requireAll", () => {
  it("conserva la marca en un checklist", () => {
    const [field] = parseFieldDefinitions([checklist]);

    expect(field?.requireAll).toBe(true);
  });

  it("la descarta si no es un checklist", () => {
    const [field] = parseFieldDefinitions([
      { ...checklist, type: "TEXT", options: undefined },
    ]);

    expect(field?.requireAll).toBeUndefined();
  });

  it("rechaza un valor que no sea booleano", () => {
    expect(parseFieldDefinitions([{ ...checklist, requireAll: "sí" }])).toEqual([]);
  });
});

describe("validación de checklist", () => {
  it("deja completar con todos los puntos marcados", () => {
    const result = validateValues(
      [checklist],
      { f_check: [...checklist.options!] },
      { enforceRequired: true },
    );

    expect(result.ok).toBe(true);
  });

  it("bloquea si falta un punto y dice cuál", () => {
    const result = validateValues(
      [checklist],
      { f_check: ["Juntas selladas", "Desagüe probado"] },
      { enforceRequired: true },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.f_check).toContain("Silicona aplicada");
    }
  });

  it("no bloquea mientras se está rellenando", () => {
    const result = validateValues(
      [checklist],
      { f_check: ["Juntas selladas"] },
      { enforceRequired: false },
    );

    expect(result.ok).toBe(true);
  });

  it("sin la marca, basta con marcar uno", () => {
    const result = validateValues(
      [{ ...checklist, requireAll: false }],
      { f_check: ["Juntas selladas"] },
      { enforceRequired: true },
    );

    expect(result.ok).toBe(true);
  });
});

describe("progreso del checklist", () => {
  it("cuenta los marcados sobre el total", () => {
    expect(
      checklistProgress(checklist, ["Juntas selladas", "Silicona aplicada"]),
    ).toEqual({ done: 2, total: 3 });
  });

  it("devuelve null si no es un checklist", () => {
    expect(
      checklistProgress({ ...checklist, type: "TEXT" }, []),
    ).toBeNull();
  });

  it("marca cada punto con su estado", () => {
    expect(checklistItems(checklist, ["Desagüe probado"])).toEqual([
      { label: "Juntas selladas", done: false },
      { label: "Desagüe probado", done: true },
      { label: "Silicona aplicada", done: false },
    ]);
  });
});
