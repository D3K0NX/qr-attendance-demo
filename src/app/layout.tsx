import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'QR Attendance Demo',
  description: 'Easy QR attendance check-in demo (Co-op Uni POC)',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="wrap">
          <div className="topbar">
            <div>
              <div style={{fontWeight:800, fontSize:20}}>QR Attendance Register</div>
              <div className="small muted">Demo POC — make attendance easier than paper</div>
            </div>
            <div className="small muted">Co-op Uni context / local demo</div>
          </div>
          {children}
          <footer>
            POC only: presence-in-area check (not high-assurance). Location used only at submit when enabled. No raw GPS tracks stored.
          </footer>
        </div>
      </body>
    </html>
  );
}
