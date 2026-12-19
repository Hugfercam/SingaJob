import type { CSSProperties } from "react";
import { luminance, validColor, type Brand } from "./brand";

export type Appearance = Pick<Brand, "primary" | "secondary">;

const channel = (hex: string, index: number) => parseInt(hex.slice(index, index + 2), 16);

function mix(color: string, target: 0 | 255, fraction: number) {
  return "#" + [1, 3, 5].map(i => {
    const value = channel(color, i);
    return Math.round(value + (target - value) * fraction).toString(16).padStart(2, "0");
  }).join("");
}

export function contrast(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function tone(hex: string, target: 0 | 255, background: string, minimum: number) {
  for (let step = 0; step < 20; step++) {
    const candidate = mix(hex, target, step / 20);
    if (contrast(candidate, background) >= minimum) return candidate;
  }
  return target ? "#ffffff" : "#000000";
}

// La tinta se usa tanto para texto sobre papel como para fondos con texto claro.
// El margen adicional protege los textos secundarios con opacidad reducida.
export function appearanceStyle(brand: Appearance) {
  if (!validColor(brand.primary) || !validColor(brand.secondary)) return undefined;
  const primary = tone(brand.primary, 0, "#f7f4ed", 7);
  const soft = mix(primary, 255, 0.92);
  return {
    "--color-brand": primary,
    "--color-brand-soft": soft,
    "--color-accent-light": tone(brand.secondary, 255, primary, 5),
    "--app-indicator": tone(brand.secondary, 0, soft, 4.5),
    "--app-stripe": brand.secondary,
  } as CSSProperties & Record<`--${string}`, string>;
}
