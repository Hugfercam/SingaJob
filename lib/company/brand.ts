export type Brand = { primary: string; secondary: string; logo: string | null };
export const defaultBrand: Brand = { primary: "#002C69", secondary: "#029F91", logo: null };
export const palettes = [
  ["Atlántico", "#123D59", "#36B8C0"],
  ["Terracota", "#7D3325", "#EE9C63"],
  ["Bosque", "#174B3E", "#A2C96F"],
  ["Grafito", "#292D37", "#E0AA36"],
] as const;
export const logoLimit = 750 * 1024;
export const logoTypes = ["image/png", "image/jpeg", "image/webp"];
export const validColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

export function luminance(color: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const channel = parseInt(color.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Elegir tinta oscura o blanca para el fondo elegido sin alterar la paleta.
export function inkOn(color: string) {
  return luminance(color) > 0.179 ? "#000000" : "#FFFFFF";
}

// La vista de Empresa y el PDF comparten la misma decisión de contraste.
export function documentColors(brand: Pick<Brand, "primary" | "secondary"> | null | undefined, fallback: string) {
  const custom = !!brand && validColor(brand.primary) && validColor(brand.secondary);
  const primary = custom ? brand.primary : fallback;
  const color = inkOn(primary);
  return {
    custom,
    accent: custom ? brand.secondary : fallback,
    heading: color === "#FFFFFF" ? primary : "#1C2534",
    fill: { backgroundColor: primary, color },
  };
}
