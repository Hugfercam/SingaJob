import { describe, expect, it } from "vitest";

import {
  isResetUsable,
  MIN_PASSWORD_LENGTH,
  resetExpiryFrom,
  RESET_REQUEST_MESSAGE,
} from "@/lib/auth/password-reset";

const now = new Date("2026-11-16T22:00:00Z");

describe("isResetUsable", () => {
  it("sirve un enlace sin usar y en plazo", () => {
    expect(
      isResetUsable(
        { expiresAt: new Date("2026-11-16T23:00:00Z"), usedAt: null },
        now,
      ),
    ).toBe(true);
  });

  it("deja de servir en cuanto se usa", () => {
    expect(
      isResetUsable(
        {
          expiresAt: new Date("2026-11-16T23:00:00Z"),
          usedAt: new Date("2026-11-16T22:10:00Z"),
        },
        now,
      ),
    ).toBe(false);
  });

  it("deja de servir al caducar", () => {
    expect(
      isResetUsable(
        { expiresAt: new Date("2026-11-16T21:59:00Z"), usedAt: null },
        now,
      ),
    ).toBe(false);
  });

  it("justo en el instante de caducidad ya no sirve", () => {
    expect(isResetUsable({ expiresAt: now, usedAt: null }, now)).toBe(false);
  });
});

describe("resetExpiryFrom", () => {
  it("da una hora de margen", () => {
    const expiry = resetExpiryFrom(now);
    expect(expiry.getTime() - now.getTime()).toBe(60 * 60 * 1000);
  });
});

describe("política de la recuperación", () => {
  it("exige la misma longitud mínima que el registro", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(10);
  });

  it("el mensaje no revela si el email existe", () => {
    expect(RESET_REQUEST_MESSAGE).toContain("Si ese email tiene cuenta");
    expect(RESET_REQUEST_MESSAGE).not.toContain("no existe");
  });
});
