import { clamp, wrap, world, type View } from "./map-geometry";
import { validReference, type Reference } from "@/lib/work-orders/site-check";

export type Coordinates = Pick<Reference, "latitude" | "longitude">;

export function offset(view: View, dx: number, dy: number): Coordinates {
  const x = wrap(view.x + dx / world(view.zoom));
  const y = clamp(view.y + dy / world(view.zoom));
  return { latitude: Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI,
    longitude: (x - 0.5) * 360 };
}

export function radiusPixels(radius: number, view: View) {
  return radius * world(view.zoom) * Math.cosh(Math.PI * (1 - 2 * view.y)) / 40075016.686;
}

export function locateOnce(): Promise<Coordinates & { accuracy: number }> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const { latitude, longitude, accuracy } = coords;
      if (!validReference({ latitude, longitude, radiusMeters: 1 }) || !Number.isFinite(accuracy) || accuracy <= 0) {
        reject(new Error("Lectura inválida"));
      } else resolve({ latitude, longitude, accuracy });
    }, reject, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  });
}

export function searchEndpoint(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash ? url : null;
  } catch { return null; }
}

export async function searchAddress(endpoint: URL, address: string) {
  const url = new URL(endpoint);
  url.searchParams.set("q", address.trim());
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "4");
  const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer",
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Búsqueda no disponible");
  const results: unknown = await response.json();
  if (!Array.isArray(results)) return [];
  return results.slice(0, 4).flatMap(r => {
    if (typeof r?.display_name !== "string" || !String(r.lat ?? "").trim() || !String(r.lon ?? "").trim()) return [];
    const point = { latitude: Number(r.lat), longitude: Number(r.lon) };
    return validReference({ ...point, radiusMeters: 1 }) ? [{ ...point, label: r.display_name.slice(0, 220) as string }] : [];
  });
}
