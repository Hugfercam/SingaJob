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
import { checkRateLimit } from "./rate-limit";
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

  const limit = checkRateLimit(`reset:${email}`);

  if (!limit.allowed) {
    // Sin pistas: mismo mensaje que si se hubiera enviado.
    return { ok: RESET_REQUEST_MESSAGE };
  }

  const prisma = getPrisma();
  const user = await prisma.user.findFirst({
    where: { email, active: true },
    select: { id: true, name: true },
  });

  if (user) {
    const token = generateSessionToken();
    const now = new Date();

    // Un enlace nuevo anula los anteriores: solo puede haber uno vivo.
    await prisma.$transaction([
      prisma.passwordReset.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      }),
      prisma.passwordReset.create({
        data: {
          userId: user.id,
          tokenHash: hashSessionToken(token),
          expiresAt: resetExpiryFrom(now),
        },
      }),
    ]);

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
  const password = readField(formData, "password");
  const repeat = readField(formData, "repeat");

  if (!token) {
    return { error: RESET_INVALID_MESSAGE };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }

  if (password !== repeat) {
    return { error: "Las dos contraseñas no coinciden." };
  }

  const prisma = getPrisma();
  const record = await prisma.passwordReset.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  });

  if (!record || !isResetUsable(record, new Date())) {
    return { error: RESET_INVALID_MESSAGE };
  }

  const passwordHash = await hashPassword(password);
  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordReset.update({
      where: { id: record.id },
      data: { usedAt: now },
    }),
    // Si alguien había robado una sesión, deja de servir.
    prisma.session.deleteMany({ where: { userId: record.userId } }),
  ]);

  redirect("/login?recuperada=1");
}
