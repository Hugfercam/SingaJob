"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { NavPending } from "@/components/shell/nav-pending";

const icons = {
  home: "M3 11.5 12 4l9 7.5M5.5 10v9h5v-5h3v5h5v-9",
  clip: "M9 5H6a2 2 0 0 0-2 2v13h16V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 11h8m-8 4h6",
  users: "M4 19c0-3 3.5-4.5 5-4.5S14 16 14 19M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm6 0a3 3 0 1 0 0-6m-1 14c0-2 1.5-3.5 3-4s3 1 3 4",
  clock: "M12 7.5V12l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
  quote: "M7 4h7l4 4v12H7zM14 4v4h4M10 13h5M10 16h5",
  team: "M4 16v-2a8 8 0 0 1 6-8M14 6a8 8 0 0 1 6 8v2M10 11V4h4v7M2 16h20v3H2z",
  layers: "m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

type Item = { href: string; label: string; icon: keyof typeof icons };
const jornada: Item = { href: "/jornada", label: "Jornada", icon: "clock" };
const more: Item = { href: "/mas", label: "Más", icon: "more" };

const office: Item[] = [
  { href: "/panel", label: "Hoy", icon: "home" },
  { href: "/partes", label: "Partes", icon: "clip" },
  jornada,
  { href: "/clientes", label: "Clientes", icon: "users" },
];
const management: Item[] = [
  { href: "/presupuestos", label: "Presupuestos", icon: "quote" },
  { href: "/equipo", label: "Equipo", icon: "team" },
  { href: "/plantillas", label: "Plantillas", icon: "layers" },
];
const technician: Item[] = [
  { href: "/partes", label: "Mis partes", icon: "clip" },
  jornada,
  more,
];

export function Nav({ isOffice, corporateName }: { isOffice: boolean; corporateName?: string }) {
  const pathname = usePathname();
  const matches = ({ href }: Item) => pathname === href || pathname.startsWith(href + "/");

  function links(items: Item[], mobile: boolean) {
    return items.map((item) => {
      const active = matches(item) || (mobile && isOffice && item.href === more.href && management.some(matches));
      const layout = mobile
        ? "min-w-0 flex-1 flex-col justify-center gap-1 py-2 text-[clamp(11px,3.55vw,0.8125rem)]"
        : "gap-3 rounded-control px-4 py-3 text-base focus-visible:outline-paper";
      const tone = mobile
        ? active ? "bg-brand-soft font-bold text-brand" : "font-medium text-ink-soft hover:bg-paper"
        : active ? "bg-paper font-bold text-brand" : "font-medium text-paper hover:bg-paper/15";
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={`tap relative flex items-center transition-colors ${layout} ${tone}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0">
            <path d={icons[item.icon]} fill="none" stroke="currentColor"
              strokeWidth={active ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {item.label}
          {mobile && active && <span aria-hidden="true" style={{ backgroundColor: "var(--app-indicator, var(--color-accent-ink))" }} className="absolute inset-x-1/4 top-0 h-1 rounded-b-full bg-accent-ink" />}
          <NavPending />
        </Link>
      );
    });
  }

  return (
    <>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto flex max-w-3xl">
          {links(isOffice ? [...office, more] : technician, true)}
        </div>
      </nav>
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto bg-brand px-4 py-6 lg:block">
        <Link href="/panel" className="mb-9 flex items-center gap-2 px-2 font-display text-3xl font-bold text-paper focus-visible:outline-paper">
          {corporateName ? (
            <span className="min-w-0">
              <span className="line-clamp-2 text-2xl leading-tight wrap-anywhere">{corporateName}</span>
              <span className="mt-2 block font-sans text-xs font-medium text-accent-light">Con SignaJob</span>
            </span>
          ) : <><Image src="/brand/mark-light.png" alt="" width={36} height={36} />SignaJob</>}
        </Link>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          {links(isOffice ? office : technician, false)}
          {isOffice && (
            <div className="mt-3 flex flex-col gap-1 border-t border-paper/25 pt-4">
              {links([...management, more], false)}
            </div>
          )}
        </nav>
      </aside>
    </>
  );
}
