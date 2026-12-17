import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { OfflineIndicator, OfflineProvider } from "@/components/offline/offline-indicator";
import { DensityToggle } from "@/components/shell/density-toggle";
import { NoticeBell } from "@/components/shell/notice-bell";
import { Nav } from "@/components/shell/nav";
import type { Role } from "@/lib/generated/prisma/client";
import { roleLabel } from "@/lib/domain/roles";

export function AppShell({
  offlineOwner,
  companyName,
  userName,
  role,
  children,
}: {
  offlineOwner: string;
  companyName: string;
  userName: string;
  role: Role;
  children: ReactNode;
}) {
  const isOffice = role === "ADMIN" || role === "MANAGER";

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#contenido" className="sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:not-sr-only focus:bg-surface focus:p-3">
        Saltar al contenido
      </a>
      <Nav isOffice={isOffice} />
      <OfflineProvider key={offlineOwner} owner={offlineOwner}>
        <header className="sticky top-0 z-10 border-b border-line bg-surface shadow-card">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:px-10 lg:py-4">
            <Link href="/panel" className="flex min-w-0 items-center gap-2.5" title="Ir a Hoy">
              <Image src="/brand/mark.png" alt="" width={36} height={36} className={`size-8 shrink-0 lg:hidden ${isOffice ? "max-[420px]:hidden" : "max-[360px]:hidden"}`} />
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold text-brand lg:text-2xl">{companyName}</p>
                <p className="truncate text-xs text-ink-soft">{userName} · {roleLabel(role)}</p>
              </div>
            </Link>
            {isOffice && <NoticeBell owner={offlineOwner} />}
            <DensityToggle compact={isOffice} />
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
