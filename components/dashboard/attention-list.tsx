import Link from "next/link";

import type { AttentionItem } from "@/lib/dashboard/queries";

const ICONS: Record<AttentionItem["kind"], string> = {
  unassigned: "M3 19a6 6 0 0 1 12 0M9 10a3 3 0 1 0 0-6 3 3 0 1 0 0 6M16 10h6m-3-3v6",
  stalled: "M12 8v4l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
  unsigned: "M3 16 15 4l3 3L6 19l-4 1zM10 19q4-6 5-2t6-1",
};

/**
 * Avisos accionables: cada uno lleva a la lista filtrada donde se resuelve.
 * Si no hay nada pendiente, no se muestra la sección.
 */
export function AttentionList({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <ul className="mt-2 divide-y divide-line">
      {items.map((item) => (
        <li key={item.kind}>
          <Link
            href={item.href}
            className="tap flex items-center gap-3 rounded-control py-3 transition-colors hover:bg-warn/5"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0 text-warn">
              <path
                d={ICONS[item.kind]}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <span className="min-w-0 flex-1 text-sm">
              <span className="block font-semibold text-ink">{item.title}</span>
              <span className="text-xs text-ink-soft">{item.detail}</span>
            </span>
            <strong className="tabular text-lg text-brand">{item.count}</strong>
            <span aria-hidden="true" className="text-xl text-brand">›</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
