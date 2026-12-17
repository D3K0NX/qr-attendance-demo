import { NextRequest } from 'next/server';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { bad, json } from '@/lib/http';

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const title = String(body?.title || '').trim();
    if (!title) return bad('Session title is required.');
    const startsAt = new Date(String(body?.startsAt || ''));
    if (Number.isNaN(startsAt.getTime())) return bad('Valid start time is required.');
    const lateAfterMin = Math.max(0, Math.min(180, Number(body?.lateAfterMin || 10)));
    const radiusM = Math.max(50, Math.min(500, Number(body?.radiusM || 150)));
    const session = await prisma.session.create({
      data: {
        ownerId: user.id,
        title,
        unitCode: String(body?.unitCode || '').trim() || null,
        venue: String(body?.venue || '').trim() || null,
        startsAt,
        lateAfterMin,
        radiusM,
        status: 'draft',
      },
    });
    await prisma.auditLog.create({ data: { actorId: user.id, sessionId: session.id, action: 'session.created', metadata: JSON.stringify({ title }) } });
    return json({ ok: true, session });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return bad('Unauthorized', 401);
    return bad('Failed to create session.', 500);
  }
}
