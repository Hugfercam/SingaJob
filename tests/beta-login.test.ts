import { describe, expect, it } from "vitest";

import { needsBetaCodeOnLogin } from "@/lib/beta/codes";

describe("needsBetaCodeOnLogin", () => {
  it("no pide código con la puerta apagada", () => {
    expect(
      needsBetaCodeOnLogin({ gateEnabled: false, companyAdmitted: false }),
    ).toBe(false);
  });

  it("no pide código a una empresa ya admitida", () => {
    expect(
      needsBetaCodeOnLogin({ gateEnabled: true, companyAdmitted: true }),
    ).toBe(false);
  });

  it("pide código a una empresa que aún no ha entrado", () => {
    expect(
      needsBetaCodeOnLogin({ gateEnabled: true, companyAdmitted: false }),
    ).toBe(true);
  });
});
