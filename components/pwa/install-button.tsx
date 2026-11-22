"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Botón para instalar la PWA.
 *
 * Chrome y Edge lanzan `beforeinstallprompt`, que se puede guardar y disparar
 * desde un botón nuestro. iOS y Safari no lo lanzan: allí solo queda explicar
 * los pasos de «Compartir → Añadir a pantalla de inicio».
 */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function subscribeToDisplayMode(callback: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", callback);

  return () => media.removeEventListener("change", callback);
}

function readInstalled(): boolean {
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

  return standalone || iosStandalone;
}


export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">(
    "idle",
  );

  const installed = useSyncExternalStore(
    subscribeToDisplayMode,
    readInstalled,
    () => false,
  );

  useEffect(() => {
    function onPrompt(event: Event) {
      // Sin `preventDefault` el navegador muestra su propio aviso y no podemos
      // ofrecer el botón.
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    }

    function onInstalled() {
      setPrompt(null);
      setStatus("done");
    }

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) {
    return (
      <p className="rounded-control bg-brand-soft px-3 py-2 text-sm text-brand">
        La aplicación ya está instalada en este dispositivo.
      </p>
    );
  }

  async function install() {
    if (!prompt) {
      return;
    }

    setStatus("working");

    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;

      if (choice.outcome === "accepted") {
        setStatus("done");
      } else {
        setStatus("idle");
      }

      setPrompt(null);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {prompt ? (
        <button
          type="button"
          onClick={() => void install()}
          disabled={status === "working"}
          className="tap w-full rounded-control bg-brand px-4 py-3 font-medium text-paper transition-colors hover:bg-brand/90 disabled:opacity-60"
        >
          {status === "working" ? "Instalando…" : "Instalar SignaJob"}
        </button>
      ) : null}

      {status === "done" ? (
        <p className="rounded-control bg-brand-soft px-3 py-2 text-sm text-brand">
          Instalada. Búscala en la pantalla de inicio.
        </p>
      ) : null}

      {status === "error" ? (
        <p
          role="alert"
          className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          No se pudo abrir el instalador. Usa el menú del navegador.
        </p>
      ) : null}

      {!prompt && status !== "done" ? (
        <p className="text-xs text-ink-soft">
          Si tu navegador no muestra el botón: en Android, menú ⋮ → «Instalar
          aplicación»; en iPhone, Compartir → «Añadir a pantalla de inicio». En
          iPhone es obligatorio instalarla para recibir avisos.
        </p>
      ) : null}
    </div>
  );
}
