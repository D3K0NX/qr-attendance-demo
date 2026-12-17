import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { fmtLocal } from '@/lib/time';
import { SessionLive } from './session-live';

export const dynamic = 'force-dynamic';

export default async function SessionPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect('/');
  const session = await prisma.session.findUnique({ where: { id: params.id }, include: { _count: { select: { checkins: true } } } });
  if (!session || session.ownerId !== user.id) notFound();

  return (
    <main>
      <div className="card">
        <div className="topbar">
          <div>
            <h1>{session.title}</h1>
            <div className="muted">{session.unitCode || 'No unit code'} {session.venue ? `• ${session.venue}` : ''}</div>
            <div className="small muted">Starts: {fmtLocal(session.startsAt)} • Late after: {session.lateAfterMin} min • Radius: {session.radiusM}m • Status: <b>{session.status}</b></div>
          </div>
          <div className="actions">
            <Link className="btn secondary" href="/dashboard">Back</Link>
            <a className="btn secondary" href={`/api/sessions/${session.id}/export`}>Export CSV</a>
          </div>
        </div>
        {session.latitude == null && <div className="notice warn">Session location not set. Open the session and allow location so student location checks work.</div>}
      </div>
      <SessionLive sessionId={session.id} initialStatus={session.status} initialHasLocation={session.latitude != null} />
    </main>
  );
}
