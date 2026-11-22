import { describe, expect, it } from "vitest";

import { telLink, whatsappLink } from "@/lib/domain/phone";

describe("telLink", () => {
  it("limpia espacios y guiones", () => {
    expect(telLink("612 34 56 78")).toBe("tel:612345678");
    expect(telLink("+34 612-34-56-78")).toBe("tel:+34612345678");
  });

  it("no devuelve enlace sin número suficiente", () => {
    expect(telLink(null)).toBeNull();
    expect(telLink("123")).toBeNull();
  });
});

describe("whatsappLink", () => {
  it("añade el prefijo de España", () => {
    expect(whatsappLink("612 34 56 78")).toBe("https://wa.me/34612345678");
  });

  it("respeta el prefijo internacional", () => {
    expect(whatsappLink("+34612345678")).toBe("https://wa.me/34612345678");
    expect(whatsappLink("+351912345678")).toBe("https://wa.me/351912345678");
  });

  it("no inventa enlaces", () => {
    expect(whatsappLink(null)).toBeNull();
    expect(whatsappLink("")).toBeNull();
  });
});
