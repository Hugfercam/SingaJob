import sharp from "sharp";
import { getPrisma } from "@/lib/db";
import { validColor, type Brand } from "./brand";
import { logoUrl } from "./logo";

export async function appBrand(companyId: string): Promise<Brand | null> {
  if (!companyId) return null;
  const brand = await getPrisma().companyBrand.findFirst({
    where: { companyId, useInApp: true },
    select: { primary: true, secondary: true, logo: true },
  });
  if (!brand || !validColor(brand.primary) || !validColor(brand.secondary)) return null;

  // El navegador solo necesita una miniatura para la cabecera.
  const logo = brand.logo ? await sharp(brand.logo, { limitInputPixels: 640 * 320 })
    .resize(192, 96, { fit: "inside", withoutEnlargement: true })
    .png().toBuffer().then(logoUrl).catch(() => null) : null;

  return { primary: brand.primary, secondary: brand.secondary, logo };
}
