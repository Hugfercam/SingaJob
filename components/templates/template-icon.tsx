import type { FieldDefinition } from "@/lib/work-orders/fields";

/** Los ejemplos se reconocen por sus campos originales, incluso si se renombran. */
export function TemplateIcon({ fields }: { fields: FieldDefinition[] }) {
  const has = (id: string) => fields.some((field) => field.id === id);
  const checklist = fields.some((field) => field.type === "CHECKLIST");
  const bath = has("f_bano_check");
  const electric = has("f_elec_check");
  const maintenance = has("f_mant_check");

  return (
    <span aria-hidden="true" className={`grid size-14 shrink-0 place-items-center rounded-card ${electric ? "bg-brand text-paper" : bath || maintenance ? "bg-accent-soft text-accent-ink" : "bg-brand-soft text-brand"}`}>
      <svg viewBox="0 0 32 32" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {bath ? (
          <path d="M3 16h26M5 16v3a6 6 0 0 0 6 6h10a6 6 0 0 0 6-6v-3M8 16V8a4 4 0 0 1 8 0M13 9h6M10 25l-1 3m13-3 1 3m-9-16v1m4-1v1" />
        ) : electric ? (
          <path d="M18 3 6 18h9l-1 11 12-16h-9z" />
        ) : maintenance ? (
          <path d="M19 5a8 8 0 0 0-7 11L4 24a3 3 0 0 0 4 4l8-8A8 8 0 0 0 27 11l-5 5-6-6 5-5z" />
        ) : (
          <>
            <rect x="6" y="5" width="20" height="23" rx="3" />
            <path d="M12 5V3h8v2M11 20h10m-10 4h6" />
            {checklist ? <path d="m11 13 3 3 7-7" /> : <path d="M11 11h10m-10 4h8" />}
          </>
        )}
      </svg>
    </span>
  );
}
