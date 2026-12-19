import { quoteTerms, suggestedValidity, type CommercialDraft } from "./commercial";

export type CompanyIdentity = { name: string; cif: string; address: string; phone: string };
export const sampleDate = "17/12/2026";
export const sampleSignatures = [
  { label: "Cliente", path: "M12 52 Q72 -28 50 42 T91 41 Q128 -17 118 46 L197 34" },
  { label: "Técnico", path: "M10 48 Q74 -15 64 32 T115 28 L86 52 Q150 20 191 38" },
];

export function sampleDocument(company: CompanyIdentity, draft: CommercialDraft) {
  const date = new Date("2026-12-17T12:00:00Z");
  const days = Number(draft.validityDays);
  const validity = Number.isInteger(days) && days > 0 && days <= 365 ? suggestedValidity(days, date) : "";
  return {
    companyName: company.name.trim() || "Nombre de la empresa",
    companyCif: company.cif.trim() || null,
    companyAddress: company.address.trim() || null,
    companyPhone: company.phone.trim() || null,
    thanks: draft.thanks.trim() || null, footer: draft.footer.trim() || null,
    title: "Reforma de cocina · MUESTRA", number: "DEMO-001",
    clientName: "Residencial Olivo", clientAddress: null, clientNif: null, clientPhone: null,
    projectName: "Vivienda 2B", technicianName: "Álex Martín",
    date, documentDate: date, createdAt: date, generatedAt: date,
    validUntil: validity ? new Date(validity + "T12:00:00Z") : null,
    startedAt: new Date("2026-12-17T08:30:00"), completedAt: new Date("2026-12-17T12:30:00"),
    lines: [
      { description: "Grifo monomando", kind: "Material", quantity: "1", unitPrice: "120,00 €", total: "120,00 €" },
      { description: "Montaje de muebles", kind: "Mano de obra", quantity: "4", unitPrice: "95,00 €", total: "380,00 €" },
    ],
    subtotal: "500,00 €", linesTotal: "500,00 €", taxRate: 21, tax: "105,00 €", total: "605,00 €",
    notes: "Documento de muestra sin validez comercial.", terms: quoteTerms(draft) || null,
    fields: [{ label: "Trabajo realizado", value: "Montaje de muebles y sustitución del grifo. Comprobación de las conexiones." }],
  };
}
