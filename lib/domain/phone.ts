/**
 * Teléfonos: enlaces de llamada y WhatsApp.
 *
 * Está fuera del dominio de clientes porque ahora lo usan también los
 * empleados.
 */

/**
 * Enlace de WhatsApp a partir de un teléfono español.
 *
 * Se queda solo con los dígitos y añade el prefijo del país si falta: un
 * teléfono con espacios o guiones no sirve en `wa.me`.
 */
export function whatsappLink(phone: string | null): string | null {
  if (!phone) {
    return null;
  }

  let digits = phone.replace(/[^\d]/g, "");

  if (digits.length === 0) {
    return null;
  }

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  // Número español de nueve cifras sin prefijo.
  if (digits.length === 9) {
    digits = `34${digits}`;
  }

  return digits.length >= 10 ? `https://wa.me/${digits}` : null;
}

/** `tel:` limpio para marcar desde el móvil. */
export function telLink(phone: string | null): string | null {
  if (!phone) {
    return null;
  }

  const cleaned = phone.replace(/[^\d+]/g, "");

  return cleaned.length >= 6 ? `tel:${cleaned}` : null;
}
