import { afterEach, expect, it, vi } from "vitest";
import { noticeRequest } from "@/lib/notice-request";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("recupera una lectura tras un fallo temporal", async () => {
  vi.useFakeTimers();
  const fetch = vi.fn().mockResolvedValueOnce(new Response(null, {status: 503}))
    .mockResolvedValueOnce(Response.json({active: false}));
  vi.stubGlobal("fetch", fetch);
  const response = noticeRequest("/api/avisos/push", {method:"POST"}, true);
  await vi.advanceTimersByTimeAsync(800);
  expect(await (await response).json()).toEqual({active:false});
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("evita repetir una activación y no muestra detalles internos", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("detalle interno", {status:503}));
  vi.stubGlobal("fetch", fetch);
  await expect(noticeRequest("/api/avisos/push", {method:"POST"}))
    .rejects.toThrow("SignaJob no pudo completar la solicitud (HTTP 503).");
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("distingue sesión, respuesta inesperada y móvil sin conexión", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response(null, {status:403}))
    .mockResolvedValueOnce(new Response("<html>")).mockRejectedValueOnce(new TypeError());
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("navigator", {onLine:false});
  const read = () => noticeRequest("/api/avisos/preferencias", {}, true);
  await expect(read()).rejects.toThrow("sesión");
  await expect(read()).rejects.toThrow("Respuesta inesperada");
  await expect(read()).rejects.toThrow("Sin conexión");
  expect(fetch).toHaveBeenCalledTimes(3);
});
