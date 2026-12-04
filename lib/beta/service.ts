import { getPrisma } from "@/lib/db";

import {
  evaluateBetaCode,
  hashBetaCode,
  isBetaGateEnabled,
  normalizeBetaCode,
} from "./codes";

/**
 * Comprobación del código de acceso contra la base.
 *
 * Se separa de `codes.ts` para poder probar la lógica sin base de datos.
 */

const STATE_SELECT = {
  id: true,
  active: true,
  expiresAt: true,
  uses: true,
  maxUses: true,
} as const;

/** Vale para **entrar**: el código debe existir, estar activo y no caducado. */
export async function checkBetaCode(input: string): Promise<boolean> {
  if (!isBetaGateEnabled()) {
    return true;
  }

  if (normalizeBetaCode(input).length === 0) {
    return false;
  }

  const record = await getPrisma().betaAccessCode.findUnique({
    where: { codeHash: hashBetaCode(input) },
    select: { active: true, expiresAt: true, uses: true, maxUses: true },
  });

  return record ? evaluateBetaCode(record) === "ok" : false;
}

/**
 * Vale para **registrar una empresa**: además comprueba el tope de usos y lo
 * incrementa. El incremento es condicional, así que dos altas simultáneas con
 * el mismo código no pueden pasarse del tope.
 */
export async function redeemBetaCode(input: string): Promise<boolean> {
  if (!isBetaGateEnabled()) {
    return true;
  }

  const codeHash = hashBetaCode(input);
  const prisma = getPrisma();

  const record = await prisma.betaAccessCode.findUnique({
    where: { codeHash },
    select: STATE_SELECT,
  });

  if (!record || evaluateBetaCode(record, { checkUses: true }) !== "ok") {
    return false;
  }

  const updated = await prisma.betaAccessCode.updateMany({
    where: {
      id: record.id,
      active: true,
      ...(record.maxUses === null
        ? {}
        : { uses: { lt: record.maxUses } }),
    },
    data: { uses: { increment: 1 } },
  });

  return updated.count === 1;
}

