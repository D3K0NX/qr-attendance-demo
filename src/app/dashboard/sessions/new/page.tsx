import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { NewSessionForm } from './new-session-form';

export default async function NewSessionPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/');
  return (
    <main>
      <div className="card">
        <h1>Create attendance session</h1>
        <p className="muted">Set class details. You’ll capture the session location when you open it for check-in.</p>
        <NewSessionForm />
      </div>
    </main>
  );
}
