"use client";

import { useLinkStatus } from "next/link";

/**
 * Indicador de navegación en curso.
 *
 * Las páginas privadas son dinámicas: al pulsar un enlace, el navegador espera
 * a que el servidor responda. Sin esto no hay ninguna señal y parece que el
 * botón «no hace nada». El punto solo aparece mientras navega.
 */
export function NavPending() {
  const { pending } = useLinkStatus();

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute top-1.5 right-1.5 size-1.5 rounded-full bg-current transition-opacity duration-150 ${
        pending ? "animate-pulse opacity-80" : "opacity-0"
      }`}
    />
  );
}
