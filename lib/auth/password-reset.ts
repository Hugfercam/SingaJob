/**
 * Reglas de la recuperación de contraseña.
 *
 * Están separadas de las acciones para poder probarlas sin base de datos ni
 * correo: lo único que hay que decidir aquí es si un enlace sigue sirviendo.
 */

/** El enlace caduca pronto a propósito: es un cambio de contraseña. */
export const RESET_TTL_MINUTES = 60;

/** Mínimo de caracteres, igual que al registrarse y al aceptar una invitación. */
export const MIN_PASSWORD_LENGTH = 10;

export type ResetRecord = { expiresAt: Date; usedAt: Date | null };

/**
 * Un enlace sirve si no se ha usado y no ha caducado.
 *
 * Se comprueba en cada lectura y también al usarlo: entre abrir la página y
 * enviar el formulario puede pasar la hora.
 */
export function isResetUsable(record: ResetRecord, now: Date): boolean {
  if (record.usedAt) {
    return false;
  }

  return record.expiresAt.getTime() > now.getTime();
}

export function resetExpiryFrom(now: Date): Date {
  return new Date(now.getTime() + RESET_TTL_MINUTES * 60 * 1000);
}

/**
 * Mensaje único para cualquier email.
 *
 * Si la respuesta cambiara según exista o no la cuenta, cualquiera podría
 * averiguar quién está dado de alta.
 */
export const RESET_REQUEST_MESSAGE =
  "Si ese email tiene cuenta, te hemos enviado un enlace para cambiar la contraseña. Revisa también el correo no deseado.";

export const RESET_INVALID_MESSAGE =
  "Este enlace no es válido o ha caducado. Pide uno nuevo.";
