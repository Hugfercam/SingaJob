import { describe, expect, it } from "vitest";

import {
  formatCents,
  formatQuantity,
  lineTotalCents,
  parseCents,
  parseQuantity,
  sumCents,
} from "@/lib/work-orders/money";

describe("parseCents", () => {
  it("entiende el formato español", () => {
    expect(parseCents("12,50")).toBe(1250);
    expect(parseCents("1.234,56")).toBe(123456);
  });

  it("entiende el formato con punto decimal", () => {
    expect(parseCents("12.50")).toBe(1250);
    expect(parseCents("1,234.56")).toBe(123456);
  });

  it("acepta euros como símbolo y espacios", () => {
    expect(parseCents(" 25 € ")).toBe(2500);
  });

  it("rechaza más de dos decimales: el dinero no lleva milésimas", () => {
    expect(parseCents("0,005")).toBeNull();
    expect(parseCents("12,345")).toBeNull();
  });

  it("rechaza lo que no es un importe", () => {
    expect(parseCents("")).toBeNull();
    expect(parseCents("abc")).toBeNull();
    expect(parseCents("-5")).toBeNull();
  });
});

describe("parseQuantity", () => {
  it("acepta enteros y decimales con coma", () => {
    expect(parseQuantity("2")).toBe(2);
    expect(parseQuantity("2,5")).toBe(2.5);
  });

  it("rechaza cero, negativos y texto", () => {
    expect(parseQuantity("0")).toBeNull();
    expect(parseQuantity("-1")).toBeNull();
    expect(parseQuantity("dos")).toBeNull();
  });
});

describe("formatCents", () => {
  it("formatea en euros con dos decimales", () => {
    expect(formatCents(123456)).toContain("1234,56");
    expect(formatCents(123456)).toContain("€");
  });

  it("agrupa los miles a partir de cinco cifras, como en español", () => {
    expect(formatCents(1234567)).toContain("12.345,67");
  });
});

describe("formatQuantity", () => {
  it("quita los ceros de relleno", () => {
    expect(formatQuantity(2)).toBe("2");
    expect(formatQuantity(2.5)).toBe("2,5");
  });
});

describe("totales", () => {
  it("multiplica cantidad por precio en céntimos", () => {
    expect(lineTotalCents(2.5, 1250)).toBe(3125);
  });

  it("redondea al céntimo", () => {
    expect(lineTotalCents(0.333, 1000)).toBe(333);
  });

  it("suma líneas sin errores de coma flotante", () => {
    expect(sumCents([10, 20, 30])).toBe(60);
    expect(sumCents([])).toBe(0);
  });
});
