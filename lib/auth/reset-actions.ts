"use server";

import { redirect } from "next/navigation";

import { getPrisma } from "@/lib/db";
import { isValidEmail, normalizeEmail } from "@/lib/domain/email";
import { sendEmail } from "@/lib/email/client";
import { passwordResetEmail } from "@/lib/email/templates";
import { readField } from "@/lib/forms";

import { hashPassword } from "./password";
import {
  isResetUsable,
  MIN_PASSWORD_LENGTH,
  RESET_INVALID_MESSAGE,
  RESET_REQUEST_MESSAGE,
  resetExpiryFrom,
} from "./password-reset";
import { attemptDigest, checkRateLimit } from "./rate-limit";
import { lockActiveAccount, revokeAccess } from "./account";
import { generateSessionToken, hashSessionToken } from "./token";

export type ResetState = { ok: string } | { error: string } | null;

/**
 * Pide un enlace de recuperación.
 *
 * Responde siempre lo mismo, exista o no la cuenta: si el mensaje cambiara,
 * cualquiera podría averiguar qué emails están dados de alta.
 */
export async function requestPasswordReset(
  _previousState: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const email = normalizeEmail(readField(formData, "email"));

  if (!isValidEmail(email)) {
    return { error: "Ese email no parece válido." };
  }

  const limit = await checkRateLimit(`reset:${email}`).catch(() => null);
  if (!limit) return { error: "No se pudo procesar la solicitud. Inténtalo más tarde." };

  if (!limit.allowed) {
    // Sin pistas: mismo mensaje que si se hubiera enviado.
    return { ok: RESET_REQUEST_MESSAGE };
  }

  const prisma = getPrisma();
  const user = await prisma.user.findFirst({
    where: { email, active: true },
    select: { id: true, name: true, accessVersion: true },
  });

  if (user) {
    const token = generateSessionToken();
    const now = new Date();

    // Un enlace nuevo anula los anteriores: solo puede haber uno vivo.
    const issued = await prisma.$transaction(async tx => {
      if (!await lockActiveAccount(tx, user.id, user.accessVersion)) return false;
      await tx.passwordReset.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      });
      await tx.passwordReset.create({
        data: {
          userId: user.id,
          tokenHash: hashSessionToken(token),
          expiresAt: resetExpiryFrom(now),
        },
      });
      return true;
    });
    if (!issued) return { ok: RESET_REQUEST_MESSAGE };

    const base = (process.env.APP_URL ?? "").replace(/\/+$/, "");

    if (base) {
      const result = await sendEmail({
        to: email,
        content: passwordResetEmail({
          name: user.name,
          link: `${base}/recuperar/${token}`,
          expiresAt: resetExpiryFrom(now),
        }),
      });

      if (!result.ok) {
        console.warn("[email] recuperación no enviada:", result.reason, result.message);
      }
    }
  }

  return { ok: RESET_REQUEST_MESSAGE };
}

/** Cambia la contraseña con un enlace válido y cierra todas las sesiones. */
export async function setNewPassword(
  _previousState: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const token = readField(formData, "token");
  const password = readField(formData, "password", false);
  const repeat = readField(formData, "repeat", false);

  if (!token) {
    return { error: RESET_INVALID_MESSAGE };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }

  if (password.length > 200) return { error: "La contraseña no puede pasar de 200 caracteres." };
  if (password !== repeat) {
    return { error: "Las dos contraseñas no coinciden." };
  }

  const prisma = getPrisma();
  const record = await prisma.passwordReset.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: { id: true, userId: true, expiresAt: true, usedAt: true,
      user: { select: { active: true, accessVersion: true, email: true } } },
  });

  if (!record?.user.active || !isResetUsable(record, new Date())) {
    return { error: RESET_INVALID_MESSAGE };
  }

  const passwordHash = await hashPassword(password);
  const changed = await prisma.$transaction(async tx => {
    if (!await lockActiveAccount(tx, record.userId, record.user.accessVersion)) return false;
    const now = new Date();
    const claimed = await tx.passwordReset.updateMany({
      where: { id: record.id, userId: record.userId, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (!claimed.count) return false;
    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash, accessVersion: { increment: 1 } },
    });
    await revokeAccess(tx, record.userId);
    await tx.authAttempt.deleteMany({ where: { digest: attemptDigest(`login:${record.user.email}`) } });
    return true;
  });
  if (!changed) return { error: RESET_INVALID_MESSAGE };

  redirect("/login?recuperada=1");
}
