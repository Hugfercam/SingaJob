import { describe, expect, it } from "vitest";

import { albaranEmail } from "@/lib/email/templates";

const content = albaranEmail({
  companyName: "Reformas Peña S.L.",
  clientName: "Eva María Flor Lozano",
  workOrderTitle: "Reforma de cocina",
  date: new Date("2026-11-15T10:00:00Z"),
});

describe("albaranEmail", () => {
  it("pone el trabajo y la empresa en el asunto", () => {
    expect(content.subject).toContain("Reforma de cocina");
    expect(content.subject).toContain("Reformas Peña S.L.");
  });

  it("saluda al cliente por su nombre", () => {
    expect(content.text).toContain("Eva María Flor Lozano");
  });

  it("menciona el adjunto, que es donde va el PDF", () => {
    expect(content.text.toLowerCase()).toContain("adjunt");
    expect(content.html.toLowerCase()).toContain("adjunto");
  });

  it("incluye la fecha del trabajo en español", () => {
    expect(content.text).toContain("15 de noviembre de 2026");
  });

  it("no inventa enlaces que no existen", () => {
    expect(content.text).not.toContain("http");
  });
});
