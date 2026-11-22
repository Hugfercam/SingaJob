import { describe, expect, it } from "vitest";

import {
  formatQuoteNumber,
  isQuoteEditable,
  isQuoteExpired,
  quoteStatusLabel,
  quoteTotals,
} from "@/lib/quotes/domain";

describe("quoteTotals", () => {
  it("suma líneas y aplica el IVA", () => {
    const totals = quoteTotals(
      [
        { quantity: 1, unitPriceCents: 18990 },
        { quantity: 2.5, unitPriceCents: 3500 },
      ],
      21,
    );

    expect(totals.subtotalCents).toBe(27740);
    expect(totals.taxCents).toBe(5825);
    expect(totals.totalCents).toBe(33565);
  });

  it("admite IVA cero", () => {
    const totals = quoteTotals([{ quantity: 1, unitPriceCents: 10000 }], 0);

    expect(totals.taxCents).toBe(0);
    expect(totals.totalCents).toBe(10000);
  });

  it("sin líneas todo es cero", () => {
    expect(quoteTotals([], 21)).toEqual({
      subtotalCents: 0,
      taxCents: 0,
      totalCents: 0,
    });
  });

  it("redondea el IVA al céntimo", () => {
    const totals = quoteTotals([{ quantity: 1, unitPriceCents: 333 }], 21);

    expect(totals.taxCents).toBe(70);
    expect(totals.totalCents).toBe(403);
  });
});

describe("isQuoteExpired", () => {
  const now = new Date("2026-11-22T12:00:00Z");

  it("caduca si sigue en borrador o enviado y pasó la fecha", () => {
    expect(
      isQuoteExpired(
        { status: "SENT", validUntil: new Date("2026-11-01T12:00:00Z") },
        now,
      ),
    ).toBe(true);
  });

  it("un aceptado no caduca aunque pasara la fecha", () => {
    expect(
      isQuoteExpired(
        { status: "ACCEPTED", validUntil: new Date("2026-11-01T12:00:00Z") },
        now,
      ),
    ).toBe(false);
  });

  it("sin fecha no caduca", () => {
    expect(isQuoteExpired({ status: "SENT", validUntil: null }, now)).toBe(false);
  });
});

describe("isQuoteEditable", () => {
  it("solo se edita en borrador o enviado", () => {
    expect(isQuoteEditable("DRAFT")).toBe(true);
    expect(isQuoteEditable("SENT")).toBe(true);
    expect(isQuoteEditable("ACCEPTED")).toBe(false);
    expect(isQuoteEditable("REJECTED")).toBe(false);
  });
});

describe("formatQuoteNumber", () => {
  it("correlativo por año con tres cifras", () => {
    expect(formatQuoteNumber(2026, 1)).toBe("2026-001");
    expect(formatQuoteNumber(2026, 42)).toBe("2026-042");
  });
});

describe("quoteStatusLabel", () => {
  it("traduce los estados", () => {
    expect(quoteStatusLabel("DRAFT")).toBe("Borrador");
    expect(quoteStatusLabel("ACCEPTED")).toBe("Aceptado");
  });
});
