import { createHash, randomInt } from "node:crypto";

/**
 * Códigos de acceso para la beta cerrada.
 *
 * Cada código abre la puerta a **una empresa**: el dueño lo recibe y lo comparte
 * con su equipo. Se guarda solo su hash, así que una filtración de la base no
 * permite reconstruirlos.
 */

/** Alfabeto sin I, L, O ni U: no se confunden al dictarlos por teléfono. */
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

const CODE_BODY_LENGTH = 8;
const PREFIX = "SIGNA";

export type GeneratedBetaCode = {
  /** Forma que se lee en voz alta: SIGNA-7K4P-2QX9. */
  code: string;
  /** Forma canónica que se guarda hasheada. */
  normalized: string;
  hash: string;
};

/** Quita guiones, espacios y minúsculas: «signa 7k4p 2qx9» también vale. */
export function normalizeBetaCode(input: string): string {
  return input.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

export function hashBetaCode(input: string): string {
  return createHash("sha256").update(normalizeBetaCode(input)).digest("hex");
}

export function generateBetaCode(): GeneratedBetaCode {
  let body = "";

  for (let index = 0; index < CODE_BODY_LENGTH; index += 1) {
    body += ALPHABET[randomInt(ALPHABET.length)];
  }

  const code = `${PREFIX}-${body.slice(0, 4)}-${body.slice(4)}`;

  return { code, normalized: normalizeBetaCode(code), hash: hashBetaCode(code) };
}

/** ¿Está activa la puerta de la beta? Se controla con `BETA_CODES=on`. */
export function isBetaGateEnabled(): boolean {
  return process.env.BETA_CODES === "on";
}

export type BetaCodeState = {
  active: boolean;
  expiresAt: Date | null;
  uses: number;
  maxUses: number | null;
};

export type BetaCodeVerdict = "ok" | "inactivo" | "caducado" | "agotado";

/**
 * Decide si un código sirve.
 *
 * `checkUses` se activa al **canjearlo** (alta de empresa), no al entrar: el
 * tope de usos limita cuántas empresas pueden registrarse con él, no cuántas
 * veces puede entrar el equipo.
 */
export function evaluateBetaCode(
  state: BetaCodeState,
  options: { now?: Date; checkUses?: boolean } = {},
): BetaCodeVerdict {
  const now = options.now ?? new Date();

  if (!state.active) {
    return "inactivo";
  }

  if (state.expiresAt && state.expiresAt.getTime() <= now.getTime()) {
    return "caducado";
  }

  if (options.checkUses && state.maxUses !== null && state.uses >= state.maxUses) {
    return "agotado";
  }

  return "ok";
}

export type LoginBetaContext = {
  gateEnabled: boolean;
  /** La empresa entró con un código: su equipo ya está dentro. */
  companyAdmitted: boolean;
};

/**
 * ¿Hay que pedir código al entrar?
 *
 * Solo a quien pertenece a una empresa que todavía no ha entrado con código. Los
 * equipos ya admitidos entran con email y contraseña, como en cualquier app.
 */
export function needsBetaCodeOnLogin({
  gateEnabled,
  companyAdmitted,
}: LoginBetaContext): boolean {
  return gateEnabled && !companyAdmitted;
}
