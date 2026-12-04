import { describe, expect, it } from "vitest";

import {
  evaluateBetaCode,
  generateBetaCode,
  hashBetaCode,
  normalizeBetaCode,
} from "@/lib/beta/codes";

describe("normalizeBetaCode", () => {
  it("acepta el código con guiones, espacios y minúsculas", () => {
    expect(normalizeBetaCode("signa-7k4p-2qx9")).toBe("SIGNA7K4P2QX9");
    expect(normalizeBetaCode(" SIGNA 7K4P 2QX9 ")).toBe("SIGNA7K4P2QX9");
  });

  it("no deja ningún separador", () => {
    expect(normalizeBetaCode("SIGNA--7K4P__2QX9")).toBe("SIGNA7K4P2QX9");
  });
});

describe("generateBetaCode", () => {
  it("tiene el formato SIGNA-XXXX-XXXX y comparte hash con su forma canónica", () => {
    const generated = generateBetaCode();

    expect(generated.code).toMatch(/^SIGNA-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(generated.hash).toBe(hashBetaCode(generated.code));
    expect(generated.hash).toBe(hashBetaCode(generated.normalized));
  });

  it("evita letras que se confunden al dictar", () => {
    for (let index = 0; index < 200; index += 1) {
      // El prefijo SIGNA lleva la I: se comprueba solo la parte aleatoria.
      const body = generateBetaCode().code.slice("SIGNA-".length);

      expect(body).not.toMatch(/[ILOU]/);
    }
  });

  it("no repite códigos", () => {
    const codes = new Set(
      Array.from({ length: 100 }, () => generateBetaCode().code),
    );

    expect(codes.size).toBe(100);
  });
});

describe("hashBetaCode", () => {
  it("da el mismo hash en mayúsculas, minúsculas o con espacios", () => {
    expect(hashBetaCode("SIGNA-7K4P-2QX9")).toBe(hashBetaCode("signa 7k4p 2qx9"));
  });

  it("es un SHA-256 en hexadecimal", () => {
    expect(hashBetaCode("SIGNA-7K4P-2QX9")).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("evaluateBetaCode", () => {
  const base = { active: true, expiresAt: null, uses: 0, maxUses: 1 };

  it("acepta un código activo sin caducidad", () => {
    expect(evaluateBetaCode(base)).toBe("ok");
  });

  it("rechaza uno desactivado", () => {
    expect(evaluateBetaCode({ ...base, active: false })).toBe("inactivo");
  });

  it("rechaza uno caducado", () => {
    expect(
      evaluateBetaCode({ ...base, expiresAt: new Date("2026-01-01T00:00:00Z") }, {
        now: new Date("2026-06-01T00:00:00Z"),
      }),
    ).toBe("caducado");
  });

  it("al canjearlo respeta el tope de usos", () => {
    expect(evaluateBetaCode({ ...base, uses: 1 }, { checkUses: true })).toBe(
      "agotado",
    );
    expect(evaluateBetaCode({ ...base, uses: 1 })).toBe("ok");
  });

  it("sin tope de usos siempre vale", () => {
    expect(
      evaluateBetaCode({ ...base, uses: 99, maxUses: null }, { checkUses: true }),
    ).toBe("ok");
  });
});
