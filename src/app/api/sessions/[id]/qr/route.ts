import { NextRequest } from 'next/server';
import QRCode from 'qrcode';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { bad, json } from '@/lib/http';
import { getOrCreateActiveToken, tokenConfig } from '@/lib/tokens';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const session = await prisma.session.findUnique({ where: { id: params.id } });
    if (!session || session.ownerId !== user.id) return bad('Session not found.', 404);
    if (session.status !== 'open') return bad('Session is not open.', 400);
    const tokenRow = await getOrCreateActiveToken(session.id);
    const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
    const url = `${origin}/checkin/${tokenRow.token}`;
    const qrDataUrl = await QRCode.toDataURL(url, { margin: 1, width: 360 });
    const cfg = tokenConfig();
    const expiresInSec = Math.max(0, Math.ceil((tokenRow.expiresAt.getTime() - Date.now()) / 1000));
    const rotateInSec = Math.max(0, Math.ceil((cfg.rotateMs - (Date.now() - tokenRow.createdAt.getTime())) / 1000));
    return json({ ok: true, url, qrDataUrl, expiresInSec, rotateInSec, graceSec: Math.floor(cfg.graceMs/1000) });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return bad('Unauthorized', 401);
    return bad('Failed to generate QR.', 500);
  }
}
