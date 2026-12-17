import { NextRequest } from 'next/server';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { bad, json } from '@/lib/http';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const session = await prisma.session.findUnique({ where: { id: params.id } });
    if (!session || session.ownerId !== user.id) return bad('Session not found.', 404);
    const checkins = await prisma.checkin.findMany({ where: { sessionId: session.id }, orderBy: { checkedInAt: 'desc' } });
    const counts = {
      total: checkins.length,
      present: checkins.filter(c => c.status === 'present').length,
      late: checkins.filter(c => c.status === 'late').length,
      verified: checkins.filter(c => c.verification === 'verified').length,
      unverified: checkins.filter(c => c.verification !== 'verified').length,
      manual: checkins.filter(c => c.isManual).length,
    };
    return json({ ok: true, session: { id: session.id, status: session.status, title: session.title }, counts, checkins });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return bad('Unauthorized', 401);
    return bad('Failed to load check-ins.', 500);
  }
}
