import { CheckinForm } from './checkin-form';
export default function CheckinPage({ params }: { params: { token: string } }) {
  return (
    <main>
      <div className="card" style={{maxWidth:720, margin:'16px auto'}}>
        <h1>Class attendance check-in</h1>
        <p className="muted">Enter your details to confirm you are attending. This is a demo POC (presence-in-area check).</p>
        <CheckinForm token={params.token} />
      </div>
    </main>
  );
}
