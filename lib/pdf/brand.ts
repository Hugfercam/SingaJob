import { documentColors } from "@/lib/company/brand";

export const issuerSelect = {
  name: true, cif: true, address: true, phone: true,
  brand: { select: { primary: true, secondary: true, logo: true } },
} as const;

export type PdfBrand = {
  primary: string;
  secondary: string;
  logo: Uint8Array | null;
};

// Sin estado compartido entre documentos de empresas distintas.
export function documentTheme(brand: PdfBrand | null | undefined, fallback: string) {
  const colors = documentColors(brand, fallback);
  const logo = colors.custom && brand?.logo ? Buffer.from(brand.logo) : null;
  return {
    ...colors,
    label: colors.custom ? { color: colors.heading } : {},
    logo: logo?.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? logo : null,
  };
}

export type DocumentTheme = ReturnType<typeof documentTheme>;
