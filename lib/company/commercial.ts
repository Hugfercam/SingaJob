export type CommercialDefaults = {
  validityDays: number | null;
  payment: string | null;
  warranty: string | null;
  thanks: string | null;
  footer: string | null;
};

export const commercialSelect = {
  validityDays: true, payment: true, warranty: true, thanks: true, footer: true,
} as const;
export const closingSelect = { thanks: true, footer: true } as const;
export const limits = { payment: 600, warranty: 600, thanks: 160, footer: 120, terms: 1500 };
export const emptyCommercial = { validityDays: "", payment: "", warranty: "", thanks: "", footer: "" };
export type CommercialDraft = typeof emptyCommercial;

export function commercialDraft(value?: CommercialDefaults | null): CommercialDraft {
  return {
    validityDays: value?.validityDays?.toString() ?? "",
    payment: value?.payment ?? "", warranty: value?.warranty ?? "",
    thanks: value?.thanks ?? "", footer: value?.footer ?? "",
  };
}

export function parseCommercial(input: CommercialDraft): CommercialDefaults | null {
  const days = input.validityDays.trim();
  if (days && (!/^\d{1,3}$/.test(days) || +days < 1 || +days > 365)) return null;
  const payment = input.payment.replace(/\r\n?/g, "\n").trim();
  const warranty = input.warranty.replace(/\r\n?/g, "\n").trim();
  const thanks = input.thanks.trim();
  const footer = input.footer.trim();
  if (payment.length > limits.payment || warranty.length > limits.warranty ||
      thanks.length > limits.thanks || footer.length > limits.footer ||
      /[\r\n]/.test(thanks + footer)) return null;
  return { validityDays: days ? +days : null, payment: payment || null, warranty: warranty || null,
    thanks: thanks || null, footer: footer || null };
}

export function quoteTerms(value?: Pick<CommercialDefaults, "payment" | "warranty"> | null) {
  return [
    value?.payment?.trim() && "Forma de pago\n" + value.payment.trim(),
    value?.warranty?.trim() && "Garantías\n" + value.warranty.trim(),
  ].filter(Boolean).join("\n\n");
}

export function closingCopy(value?: Pick<CommercialDefaults, "thanks" | "footer"> | null) {
  return { thanks: value?.thanks ?? null, footer: value?.footer ?? null };
}

// Sumar días de calendario sin mover la fecha por el cambio de hora.
export function suggestedValidity(days?: number | null, now = new Date()) {
  if (!days) return "";
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(now);
  const date = new Date(today + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
