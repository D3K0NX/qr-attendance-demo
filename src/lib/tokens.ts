import crypto from 'crypto';
import { prisma } from './db';

const ROTATE_MS = 30 * 1000;
const GRACE_MS = 90 * 1000;

export function tokenConfig() { return { rotateMs: ROTATE_MS, graceMs: GRACE_MS }; }

export async function getOrCreateActiveToken(sessionId: string) {
  const now = new Date();
  const active = await prisma.qrToken.findFirst({
    where: { sessionId, active: true, expiresAt: { gt: new Date(now.getTime() - (GRACE_MS - ROTATE_MS)) } },
    orderBy: { createdAt: 'desc' },
  });
  // Keep current token if it was created within the last rotate window
  if (active && now.getTime() - active.createdAt.getTime() < ROTATE_MS && active.expiresAt > now) {
    return active;
  }
  // Deactivate very old tokens for this session (keep recent for grace validation)
  await prisma.qrToken.updateMany({
    where: { sessionId, active: true, expiresAt: { lt: new Date(now.getTime() - GRACE_MS) } },
    data: { active: false },
  });
  const token = crypto.randomBytes(16).toString('base64url');
  return prisma.qrToken.create({
    data: { sessionId, token, expiresAt: new Date(now.getTime() + GRACE_MS), active: true },
  });
}

export async function validateToken(sessionId: string | null, token: string) {
  const now = new Date();
  const row = await prisma.qrToken.findUnique({ where: { token }, include: { session: true } });
  if (!row) return { ok: false as const, reason: 'Invalid QR code. Please scan the current code.' };
  if (sessionId && row.sessionId !== sessionId) return { ok: false as const, reason: 'QR code does not match this session.' };
  if (!row.active || row.expiresAt < now) return { ok: false as const, reason: 'QR code expired. Please scan the latest code on screen.' };
  return { ok: true as const, row };
}
