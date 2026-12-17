# QR Attendance Register (Demo POC)

A simple web demo for making class attendance easier than paper.

- **Lecturer:** creates a session, opens it, shows a QR code, watches live check-ins, closes session, exports CSV.
- **Student:** scans QR, enters name + registration number, allows a one-time location check, submits.
- **POC safety checks:** 30s rotating QR (90s grace), coarse "presence in area" location check (100–150m configurable), duplicate reg-number blocking, manual lecturer override.

> POC note: This is a convenience/presence-in-area demo, not high-assurance proof of attendance.

## Stack

- Next.js (TypeScript, App Router)
- Prisma + SQLite
- QR generation: `qrcode`

## Setup

### 1. Install
```bash
cd qr-attendance-demo
npm install
```

### 2. Configure env
```bash
cp .env.example .env
```

`.env` values:
```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="change-me-in-local-dev"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Set up database (Prisma + seed)
```bash
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
```

Seeded demo lecturer:
- Email: `lecturer@cuk.ac.ke`
- Password: `Password123!`

### 4. Run the app
```bash
npm run dev
```
Open: http://localhost:3000

## How to use the demo

### Lecturer flow
1. Sign in (or create an account).
2. Go to **Dashboard** → **New session**.
3. Enter session details (title/unit/venue/start time/late-after minutes/radius). Recommended radius: **100–150m**.
4. Open the session and click **Open session (capture location)** (allow browser location permission).
5. Show the QR code to students. QR refreshes every **30 seconds** (90-second grace for slow networks).
6. Watch the live attendance table update.
7. If a student has GPS/phone/data issues, use **Manual override / fallback check-in** (reason is logged).
8. Click **Close session** when done.
9. Click **Export CSV** to download the register.

### Student flow
1. Scan the QR code (or open the check-in link).
2. Enter **Full name** and **Registration number**.
3. Tick location consent and allow location when prompted (used once).
4. Submit and see confirmation (present/late + verification status).

## Demo checks to try

- **Valid check-in:** student submits once → recorded.
- **Duplicate:** same reg number again → blocked.
- **Late:** check in after late threshold → marked late.
- **Outside radius:** far location → rejected with clear message (lecturer can manually override).
- **Location denied/unavailable:** recorded as unverified/fallback path (no silent fail).
- **Closed/expired QR:** old/closed session token rejected.

## Notes / limits

- Coarse **presence-in-area** signal (not "inside this room").
- 30s QR rotation reduces screenshot sharing, but cannot fully stop live relay within the 90s grace window.
- Browser geolocation works best on **localhost** or **HTTPS** on mobile.
- No raw GPS tracks stored by design; only minimal check-in/audit data.
- For real use, review privacy/retention and Kenya DPA 2019 requirements (consent, minimization, access control).

## Useful commands

```bash
npm run dev            # start dev server
npm run build          # production build
npm run start          # run production build
npm run lint           # lint
npm run prisma:seed    # seed demo lecturer
```
