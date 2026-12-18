import type { SiteReason, SiteResult, SiteMoment, SiteResolution } from "@/lib/generated/prisma/client";

export const outcomes: Record<SiteResult, string> = {
  COMPATIBLE: "Compatible con la obra", OUTSIDE: "Fuera del perímetro",
  INCONCLUSIVE: "No concluyente", UNVERIFIED: "Sin verificar",
};
export const reasons: Record<SiteReason, string> = {
  INDOORS: "Lectura imprecisa en interiores", REFERENCE: "Referencia de obra incorrecta",
  NO_SIGNAL: "Problema de conexión o señal", OTHER: "Otra incidencia",
};
export const resolutions: Record<SiteResolution, string> = {
  DISREGARD: "Descartar la lectura", CONFIRM: "Mantener la lectura",
};
export type Reference = { latitude: number; longitude: number; radiusMeters: number };
export type CheckInput = {
  result: SiteResult; revision: number; referenceAt: number | null; occurredAt: number;
};
export type CheckRow = {
  id: string; moment: SiteMoment; result: SiteResult; occurredAt: string; expiresAt: string;
  reason: SiteReason | null; resolution: SiteResolution | null;
};
export type CheckOptions = { start: boolean; end: boolean; revision: number; days: number };

function validPoint(point: Pick<Reference, "latitude" | "longitude">) {
  return Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;
}

export function validReference(value: unknown): value is Reference {
  const ref = value as Reference;
  return !!ref && validPoint(ref) && Number.isInteger(ref.radiusMeters) &&
    ref.radiusMeters >= 1 && ref.radiusMeters <= 10000;
}

// Lista cerrada para la cola y para el servidor. Nunca copiar un objeto de posición.
export function parseCheck(value: unknown): CheckInput | null {
  if (!value || typeof value !== "object") return null;
  const { result, revision, referenceAt, occurredAt } = value as CheckInput;
  if (typeof result !== "string" || !Object.hasOwn(outcomes, result) ||
      !Number.isSafeInteger(revision) || revision < 1 ||
      !Number.isSafeInteger(occurredAt) || occurredAt <= 0 ||
      (referenceAt !== null && (!Number.isSafeInteger(referenceAt) || referenceAt <= 0))) return null;
  return { result, revision, referenceAt, occurredAt };
}

type Reading = { timestamp: number; coords: { latitude: number; longitude: number; accuracy: number } };

export function proximity(site: Reference, reading: Reading, now: number): SiteResult {
  const { coords, timestamp } = reading;
  if (!validReference(site) || !validPoint(coords) || !Number.isFinite(coords.accuracy) ||
      coords.accuracy <= 0 || !Number.isFinite(timestamp) || timestamp > now ||
      now - timestamp > 30000) return "INCONCLUSIVE";
  const rad = Math.PI / 180;
  const a = Math.sin((coords.latitude - site.latitude) * rad / 2) ** 2 +
    Math.cos(site.latitude * rad) * Math.cos(coords.latitude * rad) *
    Math.sin((coords.longitude - site.longitude) * rad / 2) ** 2;
  const distance = 12742000 * Math.asin(Math.sqrt(Math.min(1, a)));
  if (distance + coords.accuracy < site.radiusMeters) return "COMPATIBLE";
  if (distance - coords.accuracy > site.radiusMeters) return "OUTSIDE";
  return "INCONCLUSIVE";
}

export function readOnce(site: Reference): Promise<SiteResult> {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve("UNVERIFIED"), 10000);
    function finish(result: SiteResult) {
      clearTimeout(timer);
      resolve(result);
    }
    try {
      navigator.geolocation.getCurrentPosition(
        reading => finish(proximity(site, reading, Date.now())),
        () => finish("UNVERIFIED"),
        { maximumAge: 0, timeout: 8000, enableHighAccuracy: true },
      );
    } catch {
      finish("UNVERIFIED");
    }
  });
}
