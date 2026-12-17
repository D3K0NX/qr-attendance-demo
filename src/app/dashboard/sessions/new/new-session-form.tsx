'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

function localNow() {
  const d = new Date(); d.setSeconds(0,0);
  const pad = (n:number)=>String(n).padStart(2,'0');
  const local = new Date(d.getTime()-d.getTimezoneOffset()*60000);
  return `${local.getFullYear()}-${pad(local.getMonth()+1)}-${pad(local.getDate())}T${pad(local.getHours())}:${pad(local.getMinutes())}`;
}

export function NewSessionForm() {
  const router = useRouter();
  const [loading,setLoading]=useState(false);
  const [err,setErr]=useState('');
  const [form,setForm]=useState({
    title:'BCOM 2104 - Entrepreneurship', unitCode:'BCOM 2104', venue:'Lecture Hall A',
    startsAt: localNow(), lateAfterMin:'10', radiusM:'150'
  });
  const set = (k:string,v:string)=>setForm(f=>({...f,[k]:v}));

  async function submit(e:React.FormEvent) {
    e.preventDefault(); setLoading(true); setErr('');
    const res = await fetch('/api/sessions', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(form) });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setErr(data.error||'Failed to create session'); return; }
    router.push(`/dashboard/sessions/${data.session.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit}>
      <div className="row">
        <div><label>Session title *</label><input value={form.title} onChange={e=>set('title',e.target.value)} required placeholder="e.g. BCOM 2104 - Entrepreneurship" /></div>
        <div><label>Unit code</label><input value={form.unitCode} onChange={e=>set('unitCode',e.target.value)} placeholder="e.g. BCOM 2104" /></div>
      </div>
      <div className="row">
        <div><label>Venue / class</label><input value={form.venue} onChange={e=>set('venue',e.target.value)} placeholder="e.g. Lecture Hall A" /></div>
        <div><label>Starts at (local time) *</label><input type="datetime-local" value={form.startsAt} onChange={e=>set('startsAt',e.target.value)} required /></div>
      </div>
      <div className="row">
        <div><label>Late after (minutes)</label><input type="number" min={0} max={180} value={form.lateAfterMin} onChange={e=>set('lateAfterMin',e.target.value)} /></div>
        <div><label>Location radius (meters)</label><input type="number" min={50} max={500} value={form.radiusM} onChange={e=>set('radiusM',e.target.value)} /><div className="small muted">Recommended 100–150m for campus GPS drift.</div></div>
      </div>
      {err && <div className="notice err">{err}</div>}
      <div className="actions">
        <button type="submit" disabled={loading}>{loading?'Creating...':'Create session'}</button>
        <button type="button" className="secondary" onClick={()=>router.back()}>Cancel</button>
      </div>
    </form>
  );
}
