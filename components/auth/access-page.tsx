import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import "./access.css";

export const accessLink = "font-semibold text-brand underline underline-offset-4 hover:text-accent-ink";

export function AccessPage({
  label,
  title,
  description,
  children,
  footer,
}: {
  label: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="sj-access mx-auto grid min-h-dvh max-w-[100rem] p-5 sm:p-8 lg:grid-cols-2 lg:gap-8 lg:p-6">
      <div className="mx-auto flex w-full min-w-0 max-w-[27rem] flex-col justify-center gap-6 py-3 lg:py-6">
        <Link href="/" className="flex w-fit items-center gap-2 font-display text-3xl font-bold text-brand" aria-label="SignaJob, volver al inicio">
          <Image src="/brand/mark.png" alt="" width={44} height={44} priority />
          SignaJob
        </Link>
        <header className="mt-2">
          <p className="flex items-center gap-3 text-xs font-bold tracking-[0.16em] text-accent-ink uppercase">
            <span className="h-0.5 w-8 bg-current" />
            {label}
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight font-bold text-brand sm:text-[2.65rem]">{title}</h1>
          <p className="mt-2 text-pretty wrap-anywhere text-ink-soft">{description}</p>
        </header>
        {children}
        {footer && <div className="border-t border-line pt-5 text-sm text-ink-soft">{footer}</div>}
      </div>
      <aside aria-hidden="true" className="sj-access-photo relative hidden flex-col justify-end overflow-hidden rounded-[1.5rem] bg-brand p-10 text-paper lg:flex xl:p-14">
        <p className="font-display text-[clamp(2rem,3.8vw,4rem)] leading-[1.08] font-bold tracking-tight">
          El parte firmado<br />antes de salir<br />
          <em className="relative inline-block text-accent-light">
            de la obra.
            <svg viewBox="0 0 300 18" className="absolute top-full left-[4%] w-[96%] fill-current">
              <path d="M2 15Q137-12 298 11Q162-3 5 18Z" />
            </svg>
          </em>
        </p>
      </aside>
    </main>
  );
}
