import { describe, expect, it } from "vitest";

import {
  clientStatusLabel,
  daysSince,
  followUpLabel,
  parseTags,
  whatsappLink,
} from "@/lib/clients/domain";

describe("parseTags", () => {
  it("separa, limpia y quita repetidas", () => {
    expect(parseTags(" urgente, comunidad ,  urgente , obra grande ")).toEqual([
      "urgente",
      "comunidad",
      "obra grande",
    ]);
  });

  it("ignora vacías y comas sueltas", () => {
    expect(parseTags(",, ,")).toEqual([]);
  });

  it("limita el número de etiquetas", () => {
    const many = Array.from({ length: 20 }, (_, index) => `t${index}`).join(",");

    expect(parseTags(many)).toHaveLength(10);
  });

  it("recorta etiquetas kilométricas", () => {
    expect(parseTags("a".repeat(100))[0]).toHaveLength(24);
  });
});

describe("whatsappLink", () => {
  it("añade el prefijo de España a un móvil de nueve cifras", () => {
    expect(whatsappLink("612 34 56 78")).toBe("https://wa.me/34612345678");
  });

  it("respeta un número que ya lleva prefijo", () => {
    expect(whatsappLink("+34 612 34 56 78")).toBe("https://wa.me/34612345678");
    expect(whatsappLink("0034612345678")).toBe("https://wa.me/34612345678");
  });

  it("no inventa enlaces sin número", () => {
    expect(whatsappLink(null)).toBeNull();
    expect(whatsappLink("sin teléfono")).toBeNull();
    expect(whatsappLink("123")).toBeNull();
  });
});

describe("daysSince", () => {
  const now = new Date("2026-11-22T12:00:00Z");

  it("cuenta los días", () => {
    expect(daysSince(new Date("2026-11-20T12:00:00Z"), now)).toBe(2);
  });

  it("sin fecha devuelve null", () => {
    expect(daysSince(null, now)).toBeNull();
  });

  it("una fecha futura no da negativo", () => {
    expect(daysSince(new Date("2026-11-25T12:00:00Z"), now)).toBe(0);
  });
});

describe("followUpLabel", () => {
  const now = new Date("2026-11-22T12:00:00Z");

  it("avisa de seguimiento vencido", () => {
    expect(
      followUpLabel(
        {
          status: "ACTIVE",
          lastContactAt: now,
          nextFollowUpAt: new Date("2026-11-21T09:00:00Z"),
        },
        now,
      ),
    ).toBe("Seguimiento vencido");
  });

  it("avisa de un cliente activo sin contacto hace más de un mes", () => {
    expect(
      followUpLabel(
        {
          status: "ACTIVE",
          lastContactAt: new Date("2026-10-01T12:00:00Z"),
          nextFollowUpAt: null,
        },
        now,
      ),
    ).toContain("Sin contacto hace 52 días");
  });

  it("no molesta si el cliente es potencial", () => {
    expect(
      followUpLabel(
        {
          status: "POTENTIAL",
          lastContactAt: new Date("2026-01-01T12:00:00Z"),
          nextFollowUpAt: null,
        },
        now,
      ),
    ).toBeNull();
  });
});

describe("clientStatusLabel", () => {
  it("traduce los estados", () => {
    expect(clientStatusLabel("POTENTIAL")).toBe("Potencial");
    expect(clientStatusLabel("LOST")).toBe("Perdido");
  });
});
