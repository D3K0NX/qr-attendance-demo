import { NextRequest } from 'next/server';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { bad, json } from '@/lib/http';
import { getOrCreateActiveToken } from '@/lib/tokens';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const session = await prisma.session.findUnique({ where: { id: params.id } });
    if (!session || session.ownerId !== user.id) return bad('Session not found.', 404);
    const body = await req.json().catch(() => ({}));
    const lat = Number(body?.latitude);
    const lng = Number(body?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return bad('Lecturer location is required to open session. Please allow location access.');
    }
    const updated = await prisma.session.update({
      where: { id: session.id },
      data: {
        status: 'open',
        latitude: lat,
        longitude: lng,
        locationSetAt: new Date(),
        checkinOpenAt: session.checkinOpenAt || new Date(),
      },
    });
    await getOrCreateActiveToken(session.id);
    await prisma.auditLog.create({ data: { actorId: user.id, sessionId: session.id, action: 'session.opened', metadata: JSON.stringify({ latitude: lat, longitude: lng }) } });
    return json({ ok: true, session: updated });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return bad('Unauthorized', 401);
    return bad('Failed to open session.', 500);
  }
}
