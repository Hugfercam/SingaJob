import { describe, expect, it } from "vitest";

import { quoteEmail } from "@/lib/email/templates";

const content = quoteEmail({
  companyName: "Reformas Peña S.L.",
  clientName: "Eva María Flor Lozano",
  title: "Reforma de cocina",
  number: "2026-002",
  total: "1.815,00 €",
  validUntil: new Date("2026-12-12T12:00:00Z"),
});

describe("quoteEmail", () => {
  it("lleva número y título en el asunto", () => {
    expect(content.subject).toContain("2026-002");
    expect(content.subject).toContain("Reforma de cocina");
  });

  it("dice el importe total y la validez", () => {
    expect(content.text).toContain("1.815,00 €");
    expect(content.text).toContain("válido hasta el 12 de diciembre de 2026");
  });

  it("menciona el adjunto", () => {
    expect(content.text.toLowerCase()).toContain("adjunto");
  });

  it("no inventa enlaces", () => {
    expect(content.text).not.toContain("http");
  });

  it("funciona sin fecha de validez", () => {
    const without = quoteEmail({
      companyName: "Reformas Peña S.L.",
      clientName: "Eva",
      title: "Trabajo",
      number: "2026-003",
      total: "100,00 €",
      validUntil: null,
    });

    expect(without.text).not.toContain("válido hasta");
  });
});
