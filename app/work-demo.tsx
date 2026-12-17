"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";


const steps = [
  ["Prepara la visita", "Elige el cliente y la obra, asigna el parte y deja las instrucciones para el técnico."],
  ["Documenta la instalación", "Añade el material, las horas y una foto. Marca las comprobaciones de tu plantilla antes de terminar."],
  ["Recoge la firma", "El cliente revisa el trabajo y firma en el móvil. Ya puedes compartir el albarán en PDF."],
];

export function Signature() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 40" className="w-2/5 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round">
      <path className="sj-ink" pathLength="1" d="M2 37C83-23 42 5 23 25S56 9 49 23Q44 33 65 18Q59 26 96 21M14 35L90 27" />
    </svg>
  );
}

export function LandingMotion() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("sj-entered");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.15 });

    const main = document.querySelector(".sj-landing");
    main?.querySelectorAll("[data-paper], section:not(:first-of-type) > div, #oficios article")
      .forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return null;
}

export function WorkDemo({ children }: { children: ReactNode }) {
  const preview = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    const panel = preview.current;
    if (manual || !panel || !("IntersectionObserver" in window)) return;

    // El centro de la tarjeta cruza tres zonas de la pantalla. No se bloquea
    // el desplazamiento ni se cambia la elección de quien usa los botones.
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function update() {
      frame = 0;
      if (motion.matches || !panel) return;
      const rect = panel.getBoundingClientRect();
      const position = (rect.top + rect.height / 2) / window.innerHeight;
      setStep(position > 0.63 ? 0 : position > 0.39 ? 1 : 2);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        schedule();
        window.addEventListener("scroll", schedule);
      } else {
        window.removeEventListener("scroll", schedule);
      }
    });
    observer.observe(panel);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, [manual]);

  function select(index: number) {
    setManual(true);
    setStep(index);
  }

  return (
    <>
      <div>
        <p className="text-xs font-bold tracking-[0.18em] text-accent-ink uppercase">Cómo funciona</p>
        <h2 className="mt-4 font-display text-4xl leading-tight font-bold text-brand sm:text-5xl">
          Del trabajo al <em className="text-accent-ink">albarán.</em>
        </h2>
        <ol className="mt-6 divide-y divide-brand/15">
          {steps.map(([title, detail], index) => (
            <li key={title}>
              <button
                type="button"
                aria-pressed={step === index}
                aria-controls="parte-demo"
                className="group flex w-full cursor-pointer items-start gap-4 py-4 text-left"
                onClick={() => select(index)}
              >
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border border-accent-ink/40 font-display text-lg text-accent-ink italic transition-colors group-hover:border-accent-ink group-aria-pressed:bg-accent-ink group-aria-pressed:text-surface">
                  0{index + 1}
                </span>
                <span>
                  <span className="block font-display text-xl font-bold text-brand group-aria-pressed:text-accent-ink sm:text-2xl">{title}</span>
                  <span className="mt-1 block leading-relaxed text-ink-soft">{detail}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <figure ref={preview} id="parte-demo" className="overflow-hidden rounded-card border border-line bg-surface text-brand shadow-card">
        <div className="relative overflow-hidden">
          {children}
          <span className="absolute top-4 left-4 rounded-full bg-brand px-3 py-1.5 text-sm font-semibold text-paper">
            Parte nº 024 · {step + 1}/3
          </span>
        </div>
        <div className="h-1 bg-brand-soft">
          <div className="sj-progress" style={{ transform: "scaleX(" + (step + 1) / steps.length + ")" }} />
        </div>
        <figcaption className="p-5">
          <p className="font-display text-xl font-bold">Reforma de cocina</p>
          <div aria-live={manual ? "polite" : "off"} aria-atomic="true">
            <div key={step} className="sj-stage">
              {step === 0 && <p>09:00 · Visita asignada<br />Instalar el grifo y comprobar las conexiones.</p>}
              {step === 1 && <p>Grifo monomando · 65,00 €<br />2 h de trabajo · 80,00 € · Sin fugas</p>}
              {step === 2 && (
                <div className="flex items-center justify-between gap-2 text-brand">
                  <strong>145,00 €</strong>
                  <div className="w-20 shrink-0"><Signature /></div>
                  <span data-stamp className="-rotate-6 rounded-sm border-2 border-ok px-1 text-xs font-bold text-ok uppercase">Firmado</span>
                </div>
              )}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <a className="tap inline-flex items-center text-sm font-semibold underline underline-offset-4" href="/albaran-ejemplo.pdf">Ver PDF</a>
            <button type="button" className="tap cursor-pointer rounded-control bg-brand px-4 text-sm font-semibold text-paper hover:bg-accent-ink" onClick={() => select((step + 1) % steps.length)}>
              {step === 2 ? "Repetir ↺" : "Siguiente paso →"}
            </button>
          </div>
        </figcaption>
      </figure>
    </>
  );
}
