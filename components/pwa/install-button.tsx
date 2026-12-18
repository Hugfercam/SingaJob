"use client";

import Image from "next/image";
import { useId, useState, useSyncExternalStore } from "react";
import { Button, Card } from "@/components/ui/primitives";
import { device, displayMode, installStore, runningAsApp } from "@/lib/pwa-install";

function watchMode(update: () => void) {
  const media = window.matchMedia(displayMode);
  media.addEventListener("change", update);
  window.addEventListener("pageshow", update);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener("pageshow", update);
  };
}

const guides = {
  ios: [
    "Abre SignaJob en Safari y pulsa Compartir. Si no lo ves, abre el menú de Safari.",
    "Elige «Añadir a pantalla de inicio». Si falta, busca la opción en «Editar acciones».",
    "Activa «Abrir como app web» si aparece, conserva el nombre SignaJob y pulsa «Añadir».",
  ],
  android: [
    "Abre SignaJob en Chrome y pulsa el menú de los tres puntos ⋮.",
    "Elige «Instalar y crear acceso directo» o «Añadir a pantalla de inicio», según tu versión.",
    "Pulsa «Instalar» o confirma el acceso directo con el nombre SignaJob.",
  ],
  desktop: [
    "Abre SignaJob en Chrome o Edge y busca el icono de instalación en la barra de direcciones.",
    "Si no aparece, abre el menú del navegador y busca la opción de instalar esta página como aplicación.",
    "Si tu navegador no ofrece la instalación, guarda la página en favoritos.",
  ],
};

export function InstallButton() {
  const guideId = useId();
  const [expanded, setExpanded] = useState<boolean>();
  const state = useSyncExternalStore(installStore.subscribe, installStore.snapshot, () => "manual");
  const inApp = useSyncExternalStore(watchMode, runningAsApp, () => false);
  const installed = inApp || state === "installed";
  const native = state === "ready" || state === "working";
  const guide = !installed && !native && (expanded ?? (state === "dismissed" || state === "error"));
  const platform = guide ? device(navigator) : null;

  return (
    <Card as="section" className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <Image src="/icons/icon-192.png" width={60} height={60} unoptimized alt=""
          className="shrink-0 rounded-2xl border border-line bg-white shadow-sm" />
        <div className="min-w-0">
          <h3 className="font-display text-xl font-bold text-brand">SignaJob</h3>
          <p role="status" className="text-sm leading-relaxed text-ink-soft">
            {inApp ? "Estás usando la aplicación instalada." : installed ? "Aplicación instalada en este dispositivo."
              : state === "accepted" ? "Instalación aceptada. Busca el icono de SignaJob cuando termine."
              : "Abre tus partes desde el icono de la aplicación."}
          </p>
        </div>
      </div>
      {!installed && (
        <>
          {state === "dismissed" && <p role="status" className="text-sm text-ink-soft">
            Has cancelado la instalación. Puedes volver a intentarlo desde el menú del navegador.
          </p>}
          {state === "error" && <p role="alert" className="text-sm text-danger">
            No se pudo abrir el instalador. Sigue los pasos del navegador.
          </p>}
          <Button type="button" className="w-full" disabled={state === "working"}
            variant={guide || state === "accepted" ? "secondary" : "primary"}
            aria-expanded={native ? undefined : guide} aria-controls={guide ? guideId : undefined}
            onClick={() => {
              if (native) {
                setExpanded(undefined);
                void installStore.request();
              } else setExpanded(!guide);
            }}>
            {state === "working" ? "Abriendo instalador…" : guide ? "Ocultar pasos"
              : state === "accepted" ? "Ver pasos de instalación" : "Añadir a pantalla de inicio"}
          </Button>
          {platform && <div id={guideId} className="rounded-control bg-brand-soft p-3 text-sm text-brand">
            <h4 className="font-semibold">{platform === "ios" ? "En iPhone o iPad"
              : platform === "android" ? "En Android" : "En el ordenador"}</h4>
            <ol className="mt-2 list-decimal space-y-2 pl-5 leading-relaxed">
              {guides[platform].map(step => <li key={step}>{step}</li>)}
            </ol>
          </div>}
        </>
      )}
    </Card>
  );
}
