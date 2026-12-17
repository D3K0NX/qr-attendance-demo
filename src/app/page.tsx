import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { LoginForm } from './login-form';

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect('/dashboard');
  return (
    <main>
      <div className="grid2">
        <div className="card">
          <h1>Lecturer sign in</h1>
          <p className="muted">Sign in to create a session, show a QR code, and track attendance live.</p>
          <LoginForm />
        </div>
        <div className="card">
          <h2>How this demo works</h2>
          <ol>
            <li>Lecturer creates/opens a session (captures class location).</li>
            <li>QR code is shown on screen and refreshes every 30 seconds.</li>
            <li>Students scan, enter name + reg number, and allow location check.</li>
            <li>Attendance appears live; duplicates are blocked; CSV export available.</li>
          </ol>
          <p className="small muted">Demo account after setup: <span className="mono">lecturer@cuk.ac.ke</span> / <span className="mono">Password123!</span></p>
          <div className="notice warn small"><b>POC note:</b> Coarse “presence in area” check (100–150m). Not high-assurance proof of attendance. Manual override is available.</div>
        </div>
      </div>
    </main>
  );
}
