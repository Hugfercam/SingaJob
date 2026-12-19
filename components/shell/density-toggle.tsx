"use client";

import { useSyncExternalStore } from "react";

const EVENT = "signajob:density";
const KEY = "signajob:density";

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);

  return () => window.removeEventListener(EVENT, callback);
}

function isFieldMode() {
  return document.documentElement.dataset.density === "field";
}

/**
 * Cambia entre densidad de oficina y de obra.
 *
 * El modo se aplica con `data-density` en `<html>` (lo lee el CSS) y se guarda
 * en el dispositivo. No usa estado de React para leer del DOM: así no hay
 * desajuste al hidratar.
 */
export function DensityToggle({ compact = false }: { compact?: boolean | "wide" }) {
  const field = useSyncExternalStore(subscribe, isFieldMode, () => false);

  function toggle() {
    const next = !field;
    document.documentElement.dataset.density = next ? "field" : "office";

    try {
      localStorage.setItem(KEY, next ? "field" : "office");
    } catch {
      // Sin almacenamiento, el modo dura lo que dure la sesión.
    }

    window.dispatchEvent(new Event(EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={field}
      title={field ? "Volver al modo oficina" : "Ampliar texto y controles"}
      className="tap inline-flex shrink-0 items-center gap-2 rounded-control border border-brand px-3 py-2 text-sm font-semibold text-brand transition-colors aria-[pressed=false]:hover:bg-brand-soft aria-pressed:bg-brand aria-pressed:text-paper"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
        {field ? (
          <path
            d="M4 12l5 5L20 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M4 16v-2a8 8 0 0 1 6-8M14 6a8 8 0 0 1 6 8v2M10 11V4h4v7M2 16h20v3H2z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}
      </svg>
      <span className={compact === "wide" ? "max-[480px]:sr-only" : compact ? "max-[375px]:sr-only" : undefined}>Modo obra</span>
    </button>
  );
}
