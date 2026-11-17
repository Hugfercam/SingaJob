import { describe, expect, it } from "vitest";

import {
  entryDurationMs,
  formatClock,
  formatDuration,
  isOpen,
  totalDurationMs,
} from "@/lib/time-tracking/format";

const now = new Date("2026-11-17T18:00:00Z");

describe("entryDurationMs", () => {
  it("mide una jornada cerrada", () => {
    expect(
      entryDurationMs(
        {
          startedAt: new Date("2026-11-17T08:00:00Z"),
          endedAt: new Date("2026-11-17T15:30:00Z"),
        },
        now,
      ),
    ).toBe(7.5 * 60 * 60 * 1000);
  });

  it("una jornada abierta cuenta hasta ahora", () => {
    expect(
      entryDurationMs(
        { startedAt: new Date("2026-11-17T16:00:00Z"), endedAt: null },
        now,
      ),
    ).toBe(2 * 60 * 60 * 1000);
  });

  it("no devuelve negativos si las horas están mal", () => {
    expect(
      entryDurationMs(
        {
          startedAt: new Date("2026-11-17T19:00:00Z"),
          endedAt: new Date("2026-11-17T18:00:00Z"),
        },
        now,
      ),
    ).toBe(0);
  });
});

describe("isOpen", () => {
  it("detecta la jornada sin cerrar", () => {
    expect(isOpen({ startedAt: now, endedAt: null })).toBe(true);
    expect(isOpen({ startedAt: now, endedAt: now })).toBe(false);
  });
});

describe("formatDuration", () => {
  it("formatea horas y minutos", () => {
    expect(formatDuration(7.5 * 60 * 60 * 1000)).toBe("7 h 30 min");
  });

  it("omite los minutos cuando son cero", () => {
    expect(formatDuration(8 * 60 * 60 * 1000)).toBe("8 h");
  });

  it("usa minutos cuando no llega a una hora", () => {
    expect(formatDuration(45 * 60 * 1000)).toBe("45 min");
  });

  it("redondea hacia abajo los segundos", () => {
    expect(formatDuration(59 * 1000)).toBe("0 min");
  });
});

describe("totalDurationMs", () => {
  it("suma varias jornadas", () => {
    expect(
      totalDurationMs(
        [
          {
            startedAt: new Date("2026-11-17T08:00:00Z"),
            endedAt: new Date("2026-11-17T12:00:00Z"),
          },
          {
            startedAt: new Date("2026-11-17T13:00:00Z"),
            endedAt: new Date("2026-11-17T16:00:00Z"),
          },
        ],
        now,
      ),
    ).toBe(7 * 60 * 60 * 1000);
  });

  it("sin jornadas es cero", () => {
    expect(totalDurationMs([], now)).toBe(0);
  });
});

describe("formatClock", () => {
  it("devuelve hora y minutos", () => {
    expect(formatClock(new Date("2026-11-17T08:05:00Z"))).toMatch(/\d{2}:\d{2}/);
  });
});
