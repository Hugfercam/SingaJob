/**
 * Dinero en céntimos.
 *
 * Se guarda como entero para no arrastrar errores de coma flotante: 0,1 + 0,2
 * con decimales binarios no es 0,3. Aquí se convierte al entrar y al salir, y
 * las cuentas se hacen siempre en céntimos.
 */

/**
 * Convierte lo que escribe una persona a céntimos.
 *
 * Acepta `12`, `12,50`, `12.50`, `1.234,56` y `1,234.56`. Devuelve `null` si no
 * se puede interpretar o si es negativo.
 */
export function parseCents(input: string): number | null {
  const raw = input.trim();

  if (raw.length === 0) {
    return null;
  }

  const cleaned = raw.replace(/[€\s]/g, "");

  // Decide el separador decimal: el último que aparece manda.
  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");
  let normalized: string;

  if (lastComma >= 0 && lastDot >= 0) {
    const decimalIsComma = lastComma > lastDot;
    const thousands = decimalIsComma ? "." : ",";
    const decimal = decimalIsComma ? "," : ".";

    normalized = cleaned.split(thousands).join("").split(decimal).join(".");
  } else if (lastComma >= 0) {
    normalized = cleaned.split(",").join(".");
  } else {
    normalized = cleaned;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const cents = Math.round(Number(normalized) * 100);

  return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
}

/** Cantidad con decimales: `2`, `2,5`, `0,75`. */
export function parseQuantity(input: string): number | null {
  const raw = input.trim().replace(/[,\s]/g, ".");

  if (!/^\d+(\.\d{1,3})?$/.test(raw)) {
    return null;
  }

  const value = Number(raw);

  return Number.isFinite(value) && value > 0 ? value : null;
}

/** `1234,56 €`, con separador de miles español. */
export function formatCents(cents: number): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

/** Cantidad sin ceros de relleno: `2` y no `2,00`. */
export function formatQuantity(quantity: number): string {
  return new Intl.NumberFormat("es-ES", { maximumFractionDigits: 3 }).format(
    quantity,
  );
}

/** Total de una línea, redondeado a céntimos. */
export function lineTotalCents(
  quantity: number,
  unitPriceCents: number,
): number {
  return Math.round(quantity * unitPriceCents);
}

export function sumCents(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}
