export const policyFields = {
  purpose: "Finalidad y necesidad de la comprobación",
  basis: "Base jurídica y proporcionalidad",
  alternative: "Alternativa sin GPS ni móvil personal",
  risk: "Riesgos, medidas y evaluación de impacto",
  retention: "Motivo del plazo y procedimiento de borrado",
  information: "Cómo y cuándo informar al equipo y a sus representantes",
  contact: "Canal para ejercer derechos y pedir revisión humana",
};

export type SiteDraft = Record<keyof typeof policyFields, string> & {
  start: boolean; end: boolean; days: number | null;
};

export const emptyDraft: SiteDraft = {
  start: false, end: false, days: null, purpose: "", basis: "", alternative: "",
  risk: "", retention: "", information: "", contact: "",
};

export function parseDraft(input: unknown): SiteDraft | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const draft = input as SiteDraft;
  if (Object.keys(draft).some(key => !Object.hasOwn(emptyDraft, key))) return null;
  if (typeof draft.start !== "boolean" || typeof draft.end !== "boolean") return null;
  if (draft.days !== null && (!Number.isSafeInteger(draft.days) || draft.days < 1 || draft.days > 9999)) return null;
  const parsed = { ...emptyDraft, start: draft.start, end: draft.end, days: draft.days };
  for (const key of Object.keys(policyFields) as (keyof typeof policyFields)[]) {
    if (typeof draft[key] !== "string" || draft[key].length > 1200) return null;
    parsed[key] = draft[key].trim();
  }
  return parsed;
}
