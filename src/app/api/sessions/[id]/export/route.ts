import { NextRequest } from 'next/server';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { bad } from '@/lib/http';

function csvEscape(v: unknown) {
  const s = String(v ?? '');
  if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser();
    const session = await prisma.session.findUnique({ where: { id: params.id }, include: { checkins: { orderBy: { checkedInAt: 'asc' } } } });
    if (!session || session.ownerId !== user.id) return bad('Session not found.', 404);
    const header = ['Session','Unit Code','Venue','Full Name','Registration Number','Checked In At (UTC)','Status','Verification','Distance (m)','Accuracy (m)','Manual','Manual Reason'];
    const rows = session.checkins.map(c => [
      session.title, session.unitCode || '', session.venue || '', c.fullName, c.regNumber,
      c.checkedInAt.toISOString(), c.status, c.verification,
      c.distanceM ?? '', c.accuracyM ?? '', c.isManual ? 'yes' : 'no', c.manualReason || ''
    ]);
    const csv = [header, ...rows].map(r => r.map(csvEscape).join(',')).join('\n') + '\n';
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="attendance-${session.id}.csv"`,
      },
    });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return bad('Unauthorized', 401);
    return bad('Failed to export CSV.', 500);
  }
}
