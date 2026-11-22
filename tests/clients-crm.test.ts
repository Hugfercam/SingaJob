import { describe, expect, it } from "vitest";

import {
  attentionReason,
  clientStatusLabel,
  daysSince,
  followUpLabel,
  parseTags,
  sortByAttention,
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
describe("attentionReason", () => {
  const now = new Date("2026-11-22T12:00:00Z");

  it("el seguimiento vencido manda sobre todo lo demás", () => {
    const reason = attentionReason(
      {
        status: "ACTIVE",
        lastContactAt: new Date("2026-01-01T12:00:00Z"),
        nextFollowUpAt: new Date("2026-11-20T12:00:00Z"),
      },
      now,
    );

    expect(reason?.priority).toBe(0);
    expect(reason?.label).toContain("2 días");
  });

  it("un activo sin contacto más de 30 días pide llamada", () => {
    const reason = attentionReason(
      {
        status: "ACTIVE",
        lastContactAt: new Date("2026-10-01T12:00:00Z"),
        nextFollowUpAt: null,
      },
      now,
    );

    expect(reason?.label).toBe("Sin contacto hace 52 días");
  });

  it("no avisa de un activo con contacto reciente", () => {
    expect(
      attentionReason(
        {
          status: "ACTIVE",
          lastContactAt: new Date("2026-11-15T12:00:00Z"),
          nextFollowUpAt: null,
        },
        now,
      ),
    ).toBeNull();
  });

  it("avisa de un potencial parado desde que se creó", () => {
    const reason = attentionReason(
      {
        status: "POTENTIAL",
        lastContactAt: null,
        nextFollowUpAt: null,
        createdAt: new Date("2026-10-01T12:00:00Z"),
      },
      now,
    );

    expect(reason?.label).toContain("sin actividad");
  });

  it("no avisa de un potencial recién creado", () => {
    expect(
      attentionReason(
        {
          status: "POTENTIAL",
          lastContactAt: null,
          nextFollowUpAt: null,
          createdAt: new Date("2026-11-20T12:00:00Z"),
        },
        now,
      ),
    ).toBeNull();
  });
});

describe("sortByAttention", () => {
  it("ordena por urgencia y descarta a quien no hay que llamar", () => {
    const now = new Date("2026-11-22T12:00:00Z");
    const rows = sortByAttention(
      [
        {
          name: "Sin nada",
          status: "ACTIVE" as const,
          lastContactAt: new Date("2026-11-21T12:00:00Z"),
          nextFollowUpAt: null,
        },
        {
          name: "Frío",
          status: "ACTIVE" as const,
          lastContactAt: new Date("2026-09-01T12:00:00Z"),
          nextFollowUpAt: null,
        },
        {
          name: "Vencido",
          status: "ACTIVE" as const,
          lastContactAt: new Date("2026-11-21T12:00:00Z"),
          nextFollowUpAt: new Date("2026-11-20T12:00:00Z"),
        },
      ],
      now,
    );

    expect(rows).toHaveLength(2);
    expect(rows[0]?.client.name).toBe("Vencido");
    expect(rows[1]?.client.name).toBe("Frío");
  });
});
