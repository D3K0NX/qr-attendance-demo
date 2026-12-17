'use client';
import { useCallback, useEffect, useState } from 'react';

type Checkin = { id:string; fullName:string; regNumber:string; checkedInAt:string; status:string; verification:string; distanceM:number|null; accuracyM:number|null; isManual:boolean; manualReason:string|null; locationNote:string|null };
type Counts = { total:number; present:number; late:number; verified:number; unverified:number; manual:number };

export function SessionLive({ sessionId, initialStatus, initialHasLocation }: { sessionId:string; initialStatus:string; initialHasLocation:boolean }) {
  const [status,setStatus]=useState(initialStatus);
  const [hasLocation,setHasLocation]=useState(initialHasLocation);
  const [qr,setQr]=useState<{qrDataUrl:string; url:string; rotateInSec:number; graceSec:number}|null>(null);
  const [counts,setCounts]=useState<Counts>({total:0,present:0,late:0,verified:0,unverified:0,manual:0});
  const [checkins,setCheckins]=useState<Checkin[]>([]);
  const [msg,setMsg]=useState<{type:'err'|'ok'|'warn'; text:string}|null>(null);
  const [busy,setBusy]=useState('');
  const [tick,setTick]=useState(0);
  const [manual,setManual]=useState({fullName:'', regNumber:'', reason:''});

  const loadCheckins = useCallback(async ()=>{
    const res = await fetch(`/api/sessions/${sessionId}/checkins`, { cache:'no-store' });
    const data = await res.json();
    if (res.ok) { setCounts(data.counts); setCheckins(data.checkins); setStatus(data.session.status); }
  },[sessionId]);

  const loadQr = useCallback(async ()=>{
    if (status !== 'open') { setQr(null); return; }
    const res = await fetch(`/api/sessions/${sessionId}/qr`, { cache:'no-store' });
    const data = await res.json();
    if (res.ok) setQr(data); else setQr(null);
  },[sessionId,status]);

  useEffect(()=>{ loadCheckins(); },[loadCheckins]);
  useEffect(()=>{ loadQr(); },[loadQr]);
  useEffect(()=>{ const t = setInterval(()=>{ loadCheckins(); }, 5000); return ()=>clearInterval(t); },[loadCheckins]);
  useEffect(()=>{ if (status!=='open') return; const t=setInterval(()=>{ setTick(x=>x+1); },1000); return ()=>clearInterval(t); },[status]);
  useEffect(()=>{ if (status==='open') loadQr(); },[tick,status,loadQr]); // refresh endpoint; it rotates when needed

  async function openSession() {
    setBusy('open'); setMsg(null);
    if (!('geolocation' in navigator)) { setMsg({type:'err', text:'Geolocation is not available in this browser.'}); setBusy(''); return; }
    navigator.geolocation.getCurrentPosition(async (pos)=>{
      const res = await fetch(`/api/sessions/${sessionId}/open`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracyM: pos.coords.accuracy }) });
      const data = await res.json();
      if (!res.ok) setMsg({type:'err', text:data.error||'Could not open session.'});
      else { setStatus('open'); setHasLocation(true); setMsg({type:'ok', text:`Session opened. Location captured (accuracy ~${Math.round(pos.coords.accuracy)}m).`}); loadQr(); loadCheckins(); }
      setBusy('');
    }, (err)=>{
      setMsg({type:'err', text:`Location is required to open session: ${err.message}. Allow location and try again.`}); setBusy('');
    }, { enableHighAccuracy:true, timeout:12000, maximumAge:0 });
  }

  async function closeSession() {
    setBusy('close'); setMsg(null);
    const res = await fetch(`/api/sessions/${sessionId}/close`, { method:'POST' });
    const data = await res.json();
    if (!res.ok) setMsg({type:'err', text:data.error||'Could not close session.'});
    else { setStatus('closed'); setQr(null); setMsg({type:'ok', text:'Session closed. QR is no longer active.'}); }
    setBusy(''); loadCheckins();
  }

  async function submitManual(e:React.FormEvent) {
    e.preventDefault(); setBusy('manual'); setMsg(null);
    const res = await fetch(`/api/sessions/${sessionId}/override`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(manual) });
    const data = await res.json();
    if (!res.ok) setMsg({type:'err', text:data.error||'Manual override failed.'});
    else { setMsg({type:'ok', text:'Manual check-in recorded (audit logged).'}); setManual({fullName:'',regNumber:'',reason:''}); loadCheckins(); }
    setBusy('');
  }

  return (
    <>
      <div className="card">
        <div className="topbar">
          <h2>Session control</h2>
          <div className="actions">
            {status !== 'open' ? <button onClick={openSession} disabled={busy==='open'}>{busy==='open'?'Getting location...':'Open session (capture location)'}</button> : null}
            {status === 'open' ? <button className="danger" onClick={closeSession} disabled={busy==='close'}>{busy==='close'?'Closing...':'Close session'}</button> : null}
            <button className="secondary" onClick={()=>{loadQr(); loadCheckins();}}>Refresh</button>
          </div>
        </div>
        {msg && <div className={`notice ${msg.type}`}>{msg.text}</div>}
        <div className="grid2">
          <div>
            <div className="statrow" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(120px,1fr))',gap:10}}>
              <div className="stat"><div className="n">{counts.total}</div><div className="k">Total</div></div>
              <div className="stat"><div className="n">{counts.present}</div><div className="k">Present</div></div>
              <div className="stat"><div className="n">{counts.late}</div><div className="k">Late</div></div>
              <div className="stat"><div className="n">{counts.verified}</div><div className="k">Location verified</div></div>
              <div className="stat"><div className="n">{counts.unverified}</div><div className="k">Unverified/manual</div></div>
            </div>
            <div className="notice warn small" style={{marginTop:12}}>
              <b>Location note:</b> {hasLocation ? 'Session location captured. ' : 'No session location yet. '}
              Uses coarse presence-in-area check (default 100–150m). QR rotates every 30s (90s grace) to handle slow networks and reduce screenshot sharing.
            </div>
          </div>
          <div className="qrbox">
            {status !== 'open' && <p className="muted">Open the session to show a live QR code.</p>}
            {status === 'open' && !qr && <p className="muted">Loading QR...</p>}
            {status === 'open' && qr && (
              <>
                <img src={qr.qrDataUrl} alt="Attendance QR code" />
                <div className="big">Scan to check in</div>
                <div className="small muted">Auto-refreshes every 30s (90s grace for slow networks)</div>
                <div className="small">Refresh in ~{qr.rotateInSec}s</div>
                <div className="mono small">{qr.url}</div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Live attendance register</h2>
        <p className="small muted">Updates every 5 seconds. Export CSV for the final register.</p>
        {checkins.length === 0 ? <p className="muted">No check-ins yet.</p> : (
          <div style={{overflowX:'auto'}}>
          <table>
            <thead><tr><th>Time</th><th>Name</th><th>Reg no.</th><th>Status</th><th>Location</th><th>Distance</th><th>Note</th></tr></thead>
            <tbody>
              {checkins.map(c => (
                <tr key={c.id}>
                  <td className="small">{new Date(c.checkedInAt).toLocaleString()}</td>
                  <td>{c.fullName}{c.isManual ? <span className="pill info" style={{marginLeft:6}}>manual</span> : null}</td>
                  <td className="mono">{c.regNumber}</td>
                  <td><span className={`pill ${c.status==='present'?'ok':'warn'}`}>{c.status}</span></td>
                  <td><span className={`pill ${c.verification==='verified'?'ok':c.verification==='manual'?'info':'warn'}`}>{c.verification.replace('_',' ')}</span></td>
                  <td className="small">{c.distanceM != null ? `${c.distanceM}m` : '-'}{c.accuracyM != null ? ` (±${c.accuracyM}m)` : ''}</td>
                  <td className="small muted">{c.manualReason || c.locationNote || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Manual override / fallback check-in</h2>
        <p className="small muted">Use when a student has GPS/phone/data issues. This is logged for audit.</p>
        <form onSubmit={submitManual}>
          <div className="row">
            <div><label>Full name</label><input value={manual.fullName} onChange={e=>setManual(m=>({...m,fullName:e.target.value}))} required /></div>
            <div><label>Registration number</label><input value={manual.regNumber} onChange={e=>setManual(m=>({...m,regNumber:e.target.value}))} required /></div>
            <div><label>Reason</label><input value={manual.reason} onChange={e=>setManual(m=>({...m,reason:e.target.value}))} required placeholder="e.g. Location denied / no smartphone / GPS inaccurate" /></div>
          </div>
          <div className="actions"><button type="submit" className="secondary" disabled={busy==='manual' || status==='draft'}>{busy==='manual'?'Saving...':'Add manual check-in'}</button></div>
        </form>
      </div>
    </>
  );
}
