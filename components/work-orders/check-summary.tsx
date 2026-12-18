"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { outcomes } from "@/lib/work-orders/site-check";
import type { Summary } from "@/lib/work-orders/site-summary";

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "short", timeStyle: "short" });

export function CheckSummary({ check, workOrderId }: { check: Summary; workOrderId?: string }) {
  const [visibleUntil, setVisibleUntil] = useState("");
  useEffect(() => {
    let timer: number;
    function tick() {
      const remaining = Date.parse(check.expires) - Date.now();
      setVisibleUntil(remaining > 0 ? check.expires : "");
      if (remaining > 0) timer = window.setTimeout(tick, Math.min(remaining, 86400000));
    }
    const first = window.setTimeout(tick, 0);
    return () => { window.clearTimeout(first); window.clearTimeout(timer); };
  }, [check.expires]);

  if (!visibleUntil || visibleUntil !== check.expires) return null;
  return (
    <div className="mt-2 rounded-control bg-brand-soft px-3 py-2 text-sm text-brand">
      <p className="font-semibold">{check.result ? outcomes[check.result] : "Lectura descartada"}</p>
      <p className="mt-0.5 text-xs">Comprobación de {check.moment === "START" ? "inicio" : "cierre"} ·{" "}
        <time dateTime={check.at}>{date.format(new Date(check.at))}</time>
      </p>
      {check.pending && <p className="mt-1 font-semibold">Revisión pendiente</p>}
      {workOrderId && <Link href={"/partes/" + workOrderId} prefetch={false}
        className="tap inline-flex items-center font-semibold underline underline-offset-4">Ver parte</Link>}
    </div>
  );
}
