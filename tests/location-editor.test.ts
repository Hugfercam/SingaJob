import { afterEach, expect, it, vi } from "vitest";
import { project } from "@/lib/dashboard/map-geometry";
import { locateOnce, offset, radiusPixels, searchAddress, searchEndpoint } from "@/lib/dashboard/location-editor";

afterEach(() => vi.unstubAllGlobals());

it("mantiene la escala del radio al arrastrar o acercar el mapa", () => {
  const view = { ...project({ latitude: 40, longitude: -3 }), zoom: 17 };
  expect(offset(view, 0, 0).latitude).toBeCloseTo(40);
  expect(offset(view, 10, 0).longitude).toBeGreaterThan(-3);
  expect(offset(view, 0, -10).latitude).toBeGreaterThan(40);
  expect(radiusPixels(100, view)).toBeCloseTo(radiusPixels(50, { ...view, zoom: 18 }));
});

it("lee el GPS una vez y permite continuar si se deniega", async () => {
  const getCurrentPosition = vi.fn().mockImplementationOnce((yes, no) => no(new Error("denegado")))
    .mockImplementationOnce(yes => yes({ coords: { latitude: 1, longitude: 2, accuracy: 3, speed: 4 } }));
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } });
  await expect(locateOnce()).rejects.toThrow("denegado");
  expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  expect(await locateOnce()).toEqual({ latitude: 1, longitude: 2, accuracy: 3 });
});

it("busca solo al solicitarlo, sin credenciales ni datos del parte", async () => {
  const send = vi.fn().mockResolvedValue(Response.json([{ lat: "41", lon: "-3", display_name: "Prueba" },
    { lat: null, lon: "1", display_name: "Error" }]));
  vi.stubGlobal("fetch", send);
  expect(searchEndpoint("http://example.invalid")).toBeNull();
  expect(searchEndpoint("https://example.invalid/search?token=prueba")).toBeNull();
  const url = searchEndpoint("https://example.invalid/search")!;
  expect(send).not.toHaveBeenCalled();
  expect(await searchAddress(url, "Calle de prueba")).toEqual([{ latitude: 41, longitude: -3, label: "Prueba" }]);
  expect(send.mock.calls[0][0].searchParams.get("q")).toBe("Calle de prueba");
  expect(send.mock.calls[0][1]).toMatchObject({ credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
});
