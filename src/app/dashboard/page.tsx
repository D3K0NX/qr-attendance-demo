import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { fmtLocal } from '@/lib/time';
import { LogoutButton } from './logout-button';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const user = await getCurrentUser();
  if (!user) redirect('/');
  const sessions = await prisma.session.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { checkins: true } } },
  });
  return (
    <main>
      <div className="card">
        <div className="topbar">
          <div>
            <h1>Lecturer dashboard</h1>
            <div className="muted">Signed in as {user.name} ({user.email})</div>
          </div>
          <div className="actions">
            <Link className="btn" href="/dashboard/sessions/new">+ New session</Link>
            <LogoutButton />
          </div>
        </div>
        <div className="notice warn small"><b>Demo rule:</b> 30s rotating QR, 90s grace, 100–150m location check (configurable), manual override available. POC = “presence in area”, not high-assurance.</div>
      </div>
      <div className="card">
        <h2>Your sessions</h2>
        {sessions.length === 0 ? <p className="muted">No sessions yet. Create one to start attendance.</p> : (
          <table>
            <thead><tr><th>Session</th><th>When</th><th>Status</th><th>Check-ins</th><th></th></tr></thead>
            <tbody>
              {sessions.map(s => (
                <tr key={s.id}>
                  <td><div style={{fontWeight:600}}>{s.title}</div><div className="small muted">{s.unitCode || 'No unit code'} {s.venue ? `• ${s.venue}` : ''}</div></td>
                  <td className="small">{fmtLocal(s.startsAt)}</td>
                  <td><span className={`pill ${s.status==='open'?'ok':s.status==='closed'?'bad':'info'}`}>{s.status}</span></td>
                  <td>{s._count.checkins}</td>
                  <td><Link className="btn secondary" href={`/dashboard/sessions/${s.id}`}>Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
