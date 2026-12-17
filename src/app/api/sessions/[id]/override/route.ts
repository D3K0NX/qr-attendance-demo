import { NextRequest } from 'next/server';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { bad, json } from '@/lib/http';
import { isLate } from '@/lib/time';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const session = await prisma.session.findUnique({ where: { id: params.id } });
    if (!session || session.ownerId !== user.id) return bad('Session not found.', 404);
    const body = await req.json().catch(() => ({}));
    const fullName = String(body?.fullName || '').trim();
    const regNumber = String(body?.regNumber || '').trim().toUpperCase();
    const reason = String(body?.reason || '').trim();
    if (!fullName || !regNumber || !reason) return bad('Full name, reg number, and reason are required for manual override.');

    const now = new Date();
    const status = isLate(now, session.startsAt, session.lateAfterMin) ? 'late' : 'present';
    const existing = await prisma.checkin.findUnique({ where: { sessionId_regNumber: { sessionId: session.id, regNumber } } });
    if (existing) return bad('This registration number is already checked in for this session.', 409);

    const checkin = await prisma.checkin.create({
      data: {
        sessionId: session.id, fullName, regNumber, checkedInAt: now, status,
        verification: 'manual', isManual: true, manualReason: reason, manualActorId: user.id,
        locationNote: 'Manual lecturer override',
      },
    });
    await prisma.auditLog.create({ data: { actorId: user.id, sessionId: session.id, action: 'checkin.manual_override', metadata: JSON.stringify({ regNumber, reason }) } });
    return json({ ok: true, checkin });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return bad('Unauthorized', 401);
    return bad('Failed to save manual override.', 500);
  }
}
