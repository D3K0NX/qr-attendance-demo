'use client';
import { useEffect, useState } from 'react';

type SessionInfo = { title:string; unitCode?:string|null; venue?:string|null; startsAt:string; lateAfterMin:number; radiusM:number; locationRequired:boolean };

export function CheckinForm({ token }: { token: string }) {
  const [session,setSession]=useState<SessionInfo|null>(null);
  const [loading,setLoading]=useState(true);
  const [submitting,setSubmitting]=useState(false);
  const [fullName,setFullName]=useState('');
  const [regNumber,setRegNumber]=useState('');
  const [consent,setConsent]=useState(false);
  const [msg,setMsg]=useState<{type:'err'|'ok'|'warn'; text:string}|null>(null);
  const [done,setDone]=useState<any>(null);

  useEffect(()=>{ (async()=>{
    try {
      const res = await fetch(`/api/checkin/${token}`);
      const data = await res.json();
      if (!res.ok) setMsg({type:'err', text:data.error||'This QR code is not valid.'});
      else setSession(data.session);
    } catch { setMsg({type:'err', text:'Could not load session. Check your connection and try again.'}); }
    finally { setLoading(false); }
  })(); },[token]);

  async function getLocation(): Promise<{latitude:number;longitude:number;accuracyM:number}|{denied:true}|null> {
    if (!session?.locationRequired) return null;
    if (!('geolocation' in navigator)) return { denied:true };
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos)=> resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracyM: pos.coords.accuracy }),
        ()=> resolve({ denied:true }),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    });
  }

  async function submit(e:React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (!fullName.trim() || !regNumber.trim()) { setMsg({type:'err', text:'Name and registration number are required.'}); return; }
    if (session?.locationRequired && !consent) { setMsg({type:'err', text:'Please confirm location consent to continue (or ask lecturer for manual check-in).'}); return; }
    setSubmitting(true);
    try {
      const loc = await getLocation();
      const payload: any = { fullName: fullName.trim(), regNumber: regNumber.trim(), locationConsent: consent };
      if (loc && 'denied' in loc) { payload.locationDenied = true; }
      else if (loc) { Object.assign(payload, loc); }
      const res = await fetch(`/api/checkin/${token}`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type:'err', text: data.error || 'Check-in failed.' });
      } else {
        setDone(data);
      }
    } catch { setMsg({type:'err', text:'Network error. Please try again (safe to retry once).'}); }
    finally { setSubmitting(false); }
  }

  if (loading) return <p className="muted">Loading session...</p>;
  if (done) return (
    <div>
      <div className={`notice ${done.checkin?.status==='late' ? 'warn':'ok'}`}>
        <div className="big">{done.message || 'Check-in recorded.'}</div>
        <div style={{marginTop:8}}>
          <div><b>Name:</b> {done.checkin?.fullName}</div>
          <div><b>Reg no:</b> {done.checkin?.regNumber}</div>
          <div><b>Status:</b> {done.checkin?.status}</div>
          <div><b>Location check:</b> {String(done.checkin?.verification).replace('_',' ')}</div>
          <div><b>Time:</b> {new Date(done.checkin?.checkedInAt).toLocaleString()}</div>
        </div>
      </div>
      <p className="small muted">You can close this page. If you made a mistake, contact your lecturer.</p>
    </div>
  );

  return (
    <div>
      {session && (
        <div className="notice warn small" style={{marginBottom:12}}>
          <div className="big">{session.title}</div>
          <div>{session.unitCode ? <>{session.unitCode} • </> : null}{session.venue || 'Venue not specified'}</div>
          <div>Starts: {new Date(session.startsAt).toLocaleString()} • Late after: {session.lateAfterMin} min • Radius: {session.radiusM}m</div>
        </div>
      )}
      {msg && <div className={`notice ${msg.type}`}>{msg.text}</div>}
      {!session ? null : (
        <form onSubmit={submit}>
          <div><label htmlFor="fullName">Full name *</label><input id="fullName" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="e.g. Jane Wanjiku" required maxLength={100} autoComplete="name" /></div>
          <div><label htmlFor="regNumber">Registration number *</label><input id="regNumber" value={regNumber} onChange={e=>setRegNumber(e.target.value)} placeholder="e.g. C026-01-0001/2024" required maxLength={50} /></div>
          {session.locationRequired && (
            <div className="notice warn small">
              <label style={{display:'flex', gap:10, alignItems:'flex-start', fontWeight:500}}>
                <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} style={{width:18, height:18, marginTop:2}} />
                <span>I consent to share my location <b>once</b> for this check-in to confirm I am near the class (presence-in-area check). No continuous tracking. No raw GPS track stored.</span>
              </label>
              <div className="small muted" style={{marginTop:6}}>If you deny location or GPS fails, your check-in may be marked “unverified” for lecturer review, or you can ask for manual check-in.</div>
            </div>
          )}
          <div className="actions">
            <button type="submit" disabled={submitting}>{submitting ? 'Checking in...' : 'Check in'}</button>
          </div>
          <p className="small muted">By submitting, you confirm this is your own attendance. Duplicate registration numbers are blocked.</p>
        </form>
      )}
    </div>
  );
}
