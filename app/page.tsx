import { LandingMotion, Signature, WorkDemo } from "./work-demo";
import "./landing.css";
import { Suspense } from "react";
import { connection } from "next/server";
import { isBetaGateEnabled } from "@/lib/beta/codes";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { buttonClass } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "SignaJob — El parte que el cliente firma en el momento",
  description:
    "Partes de trabajo con fotos y la firma del cliente. El albarán en PDF al instante, con o sin cobertura. Para empresas de reformas, instalaciones y mantenimiento.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: "https://signajob.com",
    siteName: "SignaJob",
    title: "SignaJob — El parte que el cliente firma en el momento",
    description:
      "Cierra el parte en obra: fotos y firma del cliente. Albarán en PDF al instante. Funciona sin cobertura.",
  },
};

// La portada se prerenderiza salvo el aviso de acceso, que depende de la beta.
async function BetaNotice({ button = false }: { button?: boolean }) {
  await connection();
  const closed = isBetaGateEnabled();
  if (button) return closed ? "Crear cuenta con código" : "Crear cuenta gratis";
  return closed
    ? "Beta privada · Necesitas un código para crear tu empresa"
    : "Gratis durante la beta · Sin tarjeta";
}

function RegisterLabel() {
  return <Suspense fallback="Crear cuenta"><BetaNotice button /></Suspense>;
}

function BetaInfo() {
  return (
    <p className="text-sm">
      <Suspense fallback="Acceso a la beta"><BetaNotice /></Suspense>
    </p>
  );
}

const contactEmail = "signajobapp@gmail.com";
const contactHref = `mailto:${contactEmail}?subject=${encodeURIComponent("Me interesa la beta de SignaJob")}`;

const benefits = [
  ["Funciona sin cobertura", "M2 2l20 20M2 8q2-2 4-2M10 5q7-1 12 3M5 12q2-2 5-2M15 10l4 2M8 16q4-3 8 0M12 20h.01"],
  ["Fotos y materiales", "M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0"],
  ["PDF con firma", "M14 2H5v20h14V7l-5-5v6h5M8 17q5-10 4-3t4 1"],
];

export default function LandingPage() {
  return (
    <div id="inicio" className="min-h-dvh bg-paper">
      <header className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-2 border-b border-brand/25 px-3 py-4 text-brand min-[380px]:px-5 sm:px-8 lg:px-14">
        <p className="flex items-center gap-1 font-display text-xl font-bold min-[380px]:text-2xl sm:gap-2 sm:text-3xl lg:text-4xl">
          <Image src="/brand/mark.png" alt="" width={48} height={48} className="size-7 min-[380px]:size-9 sm:size-12" />
          SignaJob
        </p>
        <nav aria-label="Principal" className="flex items-center gap-3 text-sm font-medium sm:gap-5 sm:text-base lg:gap-8">
          <a className="hidden hover:underline md:block" href="#como-funciona">Cómo funciona</a>
          <a className="hidden hover:underline lg:block" href="#oficios">Oficios</a>
          <a className="hidden hover:underline md:block" href="#preguntas">Preguntas frecuentes</a>
          <a className="tap inline-flex items-center gap-2 font-semibold text-accent-ink hover:underline" href="#contacto">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="hidden size-5 lg:block">
              <rect x="2" y="4" width="20" height="16" rx="3" />
              <path d="m3 6 9 7 9-7" />
            </svg>
            Contacto
          </a>
          <Link href="/login" className="tap inline-flex items-center rounded-control border border-brand px-3 hover:bg-brand-soft sm:px-5">
            Entrar
          </Link>
        </nav>
      </header>

      <main className="sj-landing">
        <LandingMotion />
        <section aria-labelledby="titular" className="mx-auto grid max-w-[90rem] items-center gap-9 px-5 py-9 sm:px-10 lg:grid-cols-[0.94fr_1fr] lg:gap-14 lg:px-14 lg:py-10">
          <div className="text-brand">
            <p className="flex items-center gap-3 text-xs font-bold tracking-[0.18em] text-accent-ink uppercase">
              <span className="h-0.5 w-9 bg-current" />
              Partes de trabajo
            </p>
            <h1 id="titular" className="mt-5 font-display text-[clamp(2rem,10vw,4.6rem)] leading-[1.04] font-bold tracking-[-0.045em] lg:text-[min(4.95vw,4.45rem)]">
              El parte firmado<br />
              antes de salir<br />
              <em className="relative inline-block text-accent-ink">
                de la obra.
                <svg aria-hidden="true" viewBox="0 0 300 18" className="absolute top-full left-[4%] w-[96%] fill-current">
                  <path className="sj-underline" d="M2 15Q137-12 298 11Q162-3 5 18Z" />
                </svg>
              </em>
            </h1>
            <p className="mt-8 max-w-lg text-lg leading-relaxed text-pretty text-ink sm:text-xl lg:mt-10">
              El técnico añade las fotos, el cliente firma en el móvil y el albarán queda listo en PDF.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 sm:mt-8">
              <Link href="/registro" className={buttonClass({ size: "lg", className: "w-full sm:w-auto" })}>
                <RegisterLabel /> <span aria-hidden="true">→</span>
              </Link>
              <a href="/albaran-ejemplo.pdf" className="tap inline-flex cursor-pointer items-center justify-center gap-2 font-semibold underline underline-offset-4 hover:text-accent-ink max-sm:w-full">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.6">
                  <path d="M14 2H5v20h14V7l-5-5v6h5M8 12h8m-8 4h6" />
                </svg>
                Ver albarán
              </a>
            </div>
            <div className="mt-2 text-ink-soft max-sm:text-center sm:mt-4"><BetaInfo /></div>
          </div>

          <div className="relative mx-auto w-full max-w-2xl">
            <Image
              src="/firma-en-obra.webp"
              alt="Un técnico muestra en su móvil la firma del cliente en la obra"
              width={1254}
              height={1254}
              sizes="(min-width: 1440px) 672px, (min-width: 1024px) 46vw, (min-width: 768px) 672px, 100vw"
              priority
              className="w-full rounded-[1.5rem]"
            />
            <div data-paper aria-hidden="true" className="absolute bottom-[3%] left-[1%] w-[42%] -rotate-6 rounded-sm bg-surface p-[3%] text-brand shadow-2xl lg:-left-[7%] lg:w-[46%]">
              <p className="border-b border-brand pb-1 font-display text-[clamp(0.85rem,2vw,1.65rem)] font-bold">Albarán nº 024</p>
              <p className="mt-1 text-[clamp(0.62rem,1vw,0.875rem)]">Reforma de cocina</p>
              <div className="mt-2 flex items-center justify-between gap-1">
                <Signature />
                <span data-stamp className="-rotate-6 rounded-sm border-2 border-current px-1 text-[clamp(0.6rem,1.3vw,1.15rem)] font-bold text-accent-ink uppercase">Firmado</span>
              </div>
            </div>
          </div>
        </section>

        <ul className="grid grid-cols-3 bg-brand px-2 py-6 text-paper sm:px-6 lg:px-[max(3rem,calc(50%-42rem))]">
          {benefits.map(([label, path]) => (
            <li key={label} className="flex flex-col items-center justify-center gap-2 border-paper/30 px-1 text-center font-display text-sm leading-tight font-semibold text-balance not-first:border-l sm:text-lg lg:flex-row lg:gap-4 lg:text-2xl">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 shrink-0 fill-none stroke-current lg:size-10" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d={path} />
              </svg>
              {label}
            </li>
          ))}
        </ul>

        <section id="como-funciona" className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-10 lg:grid-cols-2 lg:gap-20 lg:py-24">
          <WorkDemo>
            <Image
              src="/instalacion-cocina.webp"
              alt="Prueba de caudal tras instalar un grifo monomando"
              width={1200}
              height={800}
              sizes="(min-width: 1024px) 560px, 95vw"
              className="aspect-[3/2] w-full object-cover lg:aspect-[5/3]"
            />
          </WorkDemo>
        </section>

        <section id="ejemplo" className="bg-brand text-paper">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-10 lg:grid-cols-2 lg:gap-20 lg:py-24">
            <div className="lg:order-last">
              <p className="text-xs font-bold tracking-[0.18em] text-accent-light uppercase">Un mismo parte</p>
              <h2 className="mt-4 font-display text-4xl font-bold sm:text-5xl">
                En la obra y <em className="text-accent-light">en la oficina.</em>
              </h2>
              <div className="my-8 space-y-6">
                <div>
                  <h3 className="font-display text-2xl font-bold">El técnico registra el trabajo</h3>
                  <p className="mt-2 leading-relaxed text-paper/85">
                    Anota dos horas, añade el grifo y fotografía el resultado. Si no hay cobertura, los cambios se guardan en el móvil y se sincronizan al recuperar la conexión.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold">La oficina revisa el cierre</h3>
                  <p className="mt-2 leading-relaxed text-paper/85">
                    Desde el panel puedes ver qué partes siguen abiertos, cuáles necesitan firma y cuánto suman los materiales y las horas de cada trabajo.
                  </p>
                </div>
              </div>
              <a href="/albaran-ejemplo.pdf" download className={buttonClass({ variant: "secondary", size: "lg" })}>
                Descargar ejemplo en PDF <span aria-hidden="true">↓</span>
              </a>
            </div>
            <SampleNote />
          </div>
        </section>

        <section className="border-b border-line bg-surface">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-10 lg:py-24">
            <p className={eyebrow}>Dentro de SignaJob</p>
            <h2 className={heading}>¿Qué queda por <em className="text-accent-ink">firmar?</em></h2>
            <div className="mt-10 grid gap-8 md:grid-cols-2">
              <figure>
                <div className="flex min-h-60 items-center justify-center rounded-card bg-paper p-4">
                  <Image src="/detalle-parte.webp" width={358} height={125} unoptimized alt="El parte muestra el trazo de la firma del cliente" />
                </div>
                <figcaption className="mt-5">
                  <h3 className="font-display text-2xl font-bold text-brand">En el móvil</h3>
                  <p className="mt-2 text-ink-soft">El cliente firma en pantalla. El modo obra amplía el texto y los botones para trabajar al aire libre.</p>
                </figcaption>
              </figure>
              <figure>
                <div className="flex min-h-60 items-center justify-center rounded-card bg-paper p-4">
                  <Image src="/detalle-hoy.webp" width={358} height={194} unoptimized alt="El panel Hoy avisa de tres partes completados sin firma" />
                </div>
                <figcaption className="mt-5">
                  <h3 className="font-display text-2xl font-bold text-brand">En el panel Hoy</h3>
                  <p className="mt-2 text-ink-soft">Si el cliente estaba ausente, el aviso de partes sin firma te ayuda a organizar la próxima visita.</p>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section id="oficios" className="mx-auto max-w-7xl px-5 py-16 sm:px-10 lg:py-24">
          <p className={eyebrow}>Para equipos pequeños</p>
          <h2 className={heading}>Pensado para <em className="text-accent-ink">tu oficio.</em></h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {trades.map(([title, detail, path]) => (
              <article key={title} className="border-t border-brand/25 pt-6">
                <svg viewBox="0 0 32 32" aria-hidden="true" className="size-11 fill-none stroke-accent-ink" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d={path} />
                </svg>
                <h3 className="mt-4 font-display text-2xl font-bold text-brand">{title}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="preguntas" className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-10 lg:grid-cols-[2fr_3fr] lg:py-24">
            <div>
              <p className={eyebrow}>Antes de empezar</p>
              <h2 className={heading}>Preguntas frecuentes</h2>
            </div>
            <div className="divide-y divide-line border-y border-line">
              {questions.map(([question, answer]) => (
                <details key={question} className="group">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 text-lg font-semibold text-brand hover:text-accent-ink">
                    {question}
                    <span aria-hidden="true" className="text-2xl font-normal text-accent-ink group-open:rotate-45">+</span>
                  </summary>
                  <p className="pr-6 pb-6 leading-relaxed text-ink-soft">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-brand px-5 py-16 text-center text-paper lg:py-20">
          <h2 className="mx-auto max-w-3xl font-display text-4xl font-bold sm:text-5xl">
            Tu próximo parte, <em className="text-accent-light">firmado en obra.</em>
          </h2>
          <Link href="/registro" className={buttonClass({ variant: "secondary", size: "lg", className: "mt-8 mb-4" })}>
            <RegisterLabel /> <span aria-hidden="true">→</span>
          </Link>
          <BetaInfo />
          <div id="contacto" className="mx-auto mt-10 flex max-w-3xl flex-col items-center gap-5 border-t border-paper/30 pt-8 sm:flex-row sm:justify-between sm:text-left">
            <div>
              <h3 className="font-display text-2xl font-bold">¿Te interesa probar SignaJob?</h3>
              <p className="mt-2">Escríbenos y te ayudamos a empezar en la beta.</p>
              <p className="mt-1 select-all font-semibold text-accent-light">{contactEmail}</p>
            </div>
            <a href={contactHref} className="tap inline-flex shrink-0 items-center justify-center rounded-control bg-accent-light px-5 py-3 font-semibold text-brand hover:bg-paper">
              Escribir al equipo
            </a>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-7xl px-5 py-10 text-brand sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <a href="#inicio" className="flex items-center gap-2 font-display text-2xl font-bold">
            <Image src="/brand/mark.png" alt="" width={36} height={36} />
            SignaJob
          </a>
          <nav aria-label="Pie de página" className="flex flex-wrap gap-x-6 text-sm font-medium">
            {[
              ["#como-funciona", "Cómo funciona"],
              ["#ejemplo", "Albarán de ejemplo"],
              ["#oficios", "Oficios"],
              ["#preguntas", "Preguntas frecuentes"],
              ["#contacto", "Contacto"],
            ].map(([href, label]) => (
              <a key={href} href={href} className="tap inline-flex items-center hover:underline">{label}</a>
            ))}
            <Link href="/login" className="tap inline-flex items-center underline underline-offset-4">Entrar</Link>
          </nav>
        </div>
        <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-line pt-5 text-sm text-ink-soft">
          <p>SignaJob · Partes de trabajo con firma del cliente</p>
          <p>Aviso legal y privacidad en preparación</p>
        </div>
      </footer>
    </div>
  );
}

const eyebrow = "text-xs font-bold tracking-[0.18em] text-accent-ink uppercase";
const heading = "mt-4 font-display text-4xl leading-tight font-bold text-brand sm:text-5xl";

const trades = [
  ["Reformas", "Prepara el presupuesto y deja constancia de los extras con fotos, materiales e importes en el parte.", "M3 15 16 4l13 11M6 13v15h20V13M13 28V18h6v10"],
  ["Instalaciones", "Guarda una plantilla para cada montaje. Comprueba las conexiones y adjunta una foto de la prueba final.", "M18 3 6 18h9l-1 11 12-16h-9z"],
  ["Mantenimiento", "Consulta las visitas anteriores del cliente y registra las horas y los recambios de cada reparación.", "M20 5a8 8 0 0 0-9 10L4 22a4 4 0 0 0 6 6l7-7A8 8 0 0 0 27 11l-6 5-6-6zM7 25h.1"],
];

const questions = [
  ["¿Cuánto cuesta SignaJob?", "Durante la beta puedes usarlo gratis, sin tarjeta. Te avisaremos antes de empezar a cobrar."],
  ["¿Hace falta instalar la aplicación?", "Puedes abrir SignaJob en el navegador del móvil o del ordenador. En el móvil también puedes añadirlo a la pantalla de inicio."],
  ["¿Qué pasa si no hay cobertura?", "Abre el parte antes de perder la conexión. Podrás seguir trabajando y los cambios se sincronizarán cuando vuelvas a tener red."],
  ["¿Y si el cliente no está para firmar?", "Puedes completar el parte sin firma. La oficina verá el aviso y podrás recoger la firma en otra visita."],
  ["¿Qué incluye el albarán?", "El PDF reúne los datos del trabajo, los materiales, las horas y las fotos, firmas y ubicaciones que hayas registrado."],
  ["¿Quién puede ver los datos de mi empresa?", "Cada empresa tiene su propio espacio. Para consultar las fotos y las firmas hay que iniciar sesión y tener acceso al parte."],
];

function SampleNote() {
  return (
    <article data-paper aria-labelledby="ejemplo-titulo" className="mx-auto w-full max-w-lg rounded-card bg-surface p-5 text-brand shadow-2xl sm:p-9">
      <header className="flex items-center justify-between border-b border-brand pb-3">
        <h2 id="ejemplo-titulo" className="font-display text-xl font-bold">Albarán nº 024</h2>
        <span data-stamp className="rounded border-2 border-ok px-2 py-1 text-xs font-bold text-ok uppercase">Firmado</span>
      </header>
      <p className="my-4 text-sm text-ink-soft">Ejemplo ficticio · 15/11/2026</p>
      <h3 className="font-semibold">Reforma de cocina</h3>
      <p className="mt-2 text-ink">Instalación del grifo y comprobación de las conexiones de agua.</p>
      <dl className="my-5 grid grid-cols-[1fr_auto] gap-2 border-y border-line py-4 text-sm text-ink">
        <dt>Grifo monomando</dt><dd>65,00 €</dd>
        <dt>Mano de obra · 2 h</dt><dd>80,00 €</dd>
        <dt className="font-bold">Total</dt><dd className="font-bold">145,00 €</dd>
      </dl>
      <div className="flex items-center justify-between">
        <Signature />
        <span className="text-sm text-ink-soft">09:00 – 11:00</span>
      </div>
      <p className="text-sm">Firma del cliente</p>
    </article>
  );
}
