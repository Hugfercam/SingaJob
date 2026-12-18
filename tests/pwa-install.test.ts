import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";

import manifest from "@/app/manifest";
import { createInstallStore, device } from "@/lib/pwa-install";

function setup() {
  const target = new EventTarget();
  const store = createInstallStore();
  const stop = store.listen(target);
  function offer(outcome: "accepted" | "dismissed", prompt = vi.fn(async () => {})) {
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt, userChoice: Promise.resolve({ outcome }),
    });
    target.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    return prompt;
  }
  return { target, store, offer, stop };
}

it("conserva la oferta tras navegar, consume cada evento una vez y permite reintentar", async () => {
  const { store, offer, stop } = setup();
  const first = offer("dismissed");
  const exitPage = store.subscribe(vi.fn());
  exitPage();
  expect(store.snapshot()).toBe("ready");
  await Promise.all([store.request(), store.request()]);
  expect(first).toHaveBeenCalledOnce();
  expect(store.snapshot()).toBe("dismissed");
  const second = offer("accepted");
  await store.request();
  expect(second).toHaveBeenCalledOnce();
  expect(store.snapshot()).toBe("accepted");
  stop();
});

it("aceptar la propuesta no sustituye a la confirmación de instalación", async () => {
  const { target, store, offer } = setup();
  offer("accepted");
  await store.request();
  expect(store.snapshot()).not.toBe("installed");
  target.dispatchEvent(new Event("appinstalled"));
  expect(store.snapshot()).toBe("installed");
});

it("no pierde la confirmación si se instala mientras está abierto el diálogo", async () => {
  const { target, store, offer } = setup();
  offer("accepted", vi.fn(async () => { target.dispatchEvent(new Event("appinstalled")); }));
  await store.request();
  expect(store.snapshot()).toBe("installed");
});

it("tras un error recupera la guía y admite un nuevo instalador", async () => {
  const { store, offer } = setup();
  offer("accepted", vi.fn(async (): Promise<void> => { throw new Error("cancel"); }));
  await store.request();
  expect(store.snapshot()).toBe("error");
  offer("accepted");
  expect(store.snapshot()).toBe("ready");
});

it.each([
  ["iPhone", "iPhone", 5, "ios"],
  ["Macintosh", "MacIntel", 5, "ios"],
  ["Macintosh", "MacIntel", 0, "desktop"],
  ["Android 14", "Linux", 5, "android"],
] as const)("selecciona la guía para %s en %s con %i puntos táctiles", (userAgent, platform, maxTouchPoints, expected) => {
  expect(device({ userAgent, platform, maxTouchPoints })).toBe(expected);
});

it("conserva la identidad y abre Hoy con iconos PNG de las dimensiones declaradas", () => {
  const app = manifest();
  expect(app).toMatchObject({ id: "/", start_url: "/panel", scope: "/", name: "SignaJob",
    short_name: "SignaJob", display: "standalone" });
  expect(app.icons?.some(icon => icon.purpose === "maskable")).toBe(true);
  for (const icon of [...app.icons!, { src: "/icons/apple-touch-icon.png", sizes: "180x180" }]) {
    const file = readFileSync("public" + icon.src);
    expect(file.toString("ascii", 1, 4)).toBe("PNG");
    expect(file.readUInt32BE(16) + "x" + file.readUInt32BE(20)).toBe(icon.sizes);
  }
});
