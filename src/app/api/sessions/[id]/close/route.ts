import { NextRequest } from 'next/server';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { bad, json } from '@/lib/http';

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const session = await prisma.session.findUnique({ where: { id: params.id } });
    if (!session || session.ownerId !== user.id) return bad('Session not found.', 404);
    const updated = await prisma.session.update({ where: { id: session.id }, data: { status: 'closed', checkinCloseAt: new Date() } });
    await prisma.qrToken.updateMany({ where: { sessionId: session.id, active: true }, data: { active: false } });
    await prisma.auditLog.create({ data: { actorId: user.id, sessionId: session.id, action: 'session.closed', metadata: JSON.stringify({}) } });
    return json({ ok: true, session: updated });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return bad('Unauthorized', 401);
    return bad('Failed to close session.', 500);
  }
}
