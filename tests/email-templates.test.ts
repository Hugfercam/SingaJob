import { describe, expect, it } from "vitest";

import { escapeHtml } from "@/lib/email/html";
import { invitationEmail, passwordResetEmail } from "@/lib/email/templates";

describe("escapeHtml", () => {
  it("neutraliza etiquetas y comillas", () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
  });
});

describe("invitationEmail", () => {
  const content = invitationEmail({
    companyName: "Reformas Peña S.L.",
    inviterName: "Hugo",
    roleLabel: "Técnico",
    link: "https://signajob.com/invitacion/abc123",
    expiresAt: new Date("2026-11-20T10:00:00Z"),
  });

  it("lleva la empresa y quien invita en el asunto", () => {
    expect(content.subject).toContain("Hugo");
    expect(content.subject).toContain("Reformas Peña S.L.");
  });

  it("incluye el enlace en el HTML y en el texto", () => {
    expect(content.html).toContain("https://signajob.com/invitacion/abc123");
    expect(content.text).toContain("https://signajob.com/invitacion/abc123");
  });

  it("menciona la caducidad", () => {
    expect(content.text).toContain("20 de noviembre");
  });

  it("escapa el contenido que viene de fuera", () => {
    const danger = invitationEmail({
      companyName: "<b>Mala</b>",
      inviterName: "Ana",
      roleLabel: "Técnico",
      link: "https://signajob.com/x",
      expiresAt: new Date("2026-11-20T10:00:00Z"),
    });

    expect(danger.html).not.toContain("<b>Mala</b>");
    expect(danger.html).toContain("&lt;b&gt;Mala&lt;/b&gt;");
  });
});

describe("passwordResetEmail", () => {
  const content = passwordResetEmail({
    name: "Nuria",
    link: "https://signajob.com/recuperar/xyz",
    expiresAt: new Date("2026-11-16T09:30:00Z"),
  });

  it("saluda por el nombre", () => {
    expect(content.text).toContain("Nuria");
  });

  it("explica qué hacer si no lo pidió el usuario", () => {
    expect(content.text).toContain("ignora este correo");
  });

  it("no promete que la contraseña haya cambiado", () => {
    expect(content.text).not.toContain("contraseña cambiada");
  });
});
