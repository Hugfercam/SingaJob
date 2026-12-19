import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { OfflineIndicator, OfflineProvider } from "@/components/offline/offline-indicator";
import { DensityToggle } from "@/components/shell/density-toggle";
import { NoticeBell } from "@/components/shell/notice-bell";
import { Nav } from "@/components/shell/nav";
import type { Role } from "@/lib/generated/prisma/client";
import type { Brand } from "@/lib/company/brand";
import { appearanceStyle } from "@/lib/company/appearance";
import { roleLabel } from "@/lib/domain/roles";

export function AppShell({
  brand,
  offlineOwner,
  companyName,
  userName,
  role,
  children,
}: {
  brand?: Brand | null;
  offlineOwner: string;
  companyName: string;
  userName: string;
  role: Role;
  children: ReactNode;
}) {
  const isOffice = role === "ADMIN" || role === "MANAGER";

  return (
    <div style={brand ? appearanceStyle(brand) : undefined} className="min-h-dvh bg-paper lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#contenido" className="sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:not-sr-only focus:bg-surface focus:p-3">
        Saltar al contenido
      </a>
      <Nav isOffice={isOffice} corporateName={brand ? companyName : undefined} />
      <OfflineProvider key={offlineOwner} owner={offlineOwner}>
        <header style={brand ? { borderTop: "3px solid var(--app-stripe)" } : undefined} className="sticky top-0 z-10 border-b border-line bg-surface shadow-card">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:px-10 lg:py-4">
            <Link href="/panel" className="flex min-w-0 items-center gap-2.5" title="Ir a Hoy">
              {brand ? (
                brand.logo ? <Image unoptimized src={brand.logo} width={96} height={48} alt=""
                  className="h-10 w-12 shrink-0 object-contain sm:h-12 sm:w-24" /> :
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-control bg-brand font-display text-xl font-bold text-paper">
                    {companyName.trim().charAt(0).toUpperCase()}
                  </span>
              ) : <Image src="/brand/mark.png" alt="" width={36} height={36} className="size-8 shrink-0 lg:hidden max-[420px]:hidden" />}
              <div className="min-w-0">
                <p className={`${brand ? "line-clamp-2 leading-tight wrap-anywhere" : "truncate"} font-display text-lg font-bold text-brand lg:text-2xl`}>{companyName}</p>
                <p className="truncate text-xs text-ink-soft">{userName} · {roleLabel(role)}</p>
              </div>
            </Link>
            <NoticeBell owner={offlineOwner} technician={!isOffice} />
            <DensityToggle compact={brand ? "wide" : true} />
          </div>
          <OfflineIndicator />
        </header>
        <main
          id="contenido"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-6xl scroll-mt-32 flex-col gap-7 px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] focus:outline-none sm:px-6 lg:px-10 lg:pt-9 lg:pb-12"
        >
          {children}
        </main>
      </OfflineProvider>
    </div>
  );
}
