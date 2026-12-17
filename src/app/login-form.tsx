'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function LoginForm() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('lecturer@cuk.ac.ke');
  const [password, setPassword] = useState('Password123!');
  const [msg, setMsg] = useState<{type:'err'|'ok'; text:string} | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res = await fetch(mode === 'login' ? '/api/auth/login' : '/api/auth/signup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ type: 'err', text: data.error || 'Something went wrong' }); }
      else { router.push('/dashboard'); router.refresh(); }
    } catch { setMsg({ type: 'err', text: 'Network error. Please try again.' }); }
    finally { setLoading(false); }
  }

  return (
    <form onSubmit={submit}>
      {mode === 'signup' && (
        <div><label htmlFor="name">Full name</label><input id="name" value={name} onChange={e=>setName(e.target.value)} required /></div>
      )}
      <div><label htmlFor="email">Email</label><input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required /></div>
      <div><label htmlFor="password">Password</label><input id="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} /></div>
      {msg && <div className={`notice ${msg.type}`}>{msg.text}</div>}
      <div className="actions">
        <button type="submit" disabled={loading}>{loading ? 'Please wait...' : (mode === 'login' ? 'Sign in' : 'Create account')}</button>
        <button type="button" className="secondary" onClick={() => { setMode(mode==='login'?'signup':'login'); setMsg(null); }}>
          {mode === 'login' ? 'Create account' : 'Have an account? Sign in'}
        </button>
      </div>
    </form>
  );
}
