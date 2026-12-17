# AGENTS.md — QR Attendance Register (Demo System)

This directory contains a demo implementation of the **Online QR Code Attendance Register** described in `/home/syndicate/Documents/qr-attendance-register-plan.pdf` (generated 2026-12-04). Use this file as the working guide for agents and contributors building or iterating on the demo.

## Project goal

Build an online QR code attendance register where an organizer creates attendance sessions, attendees check in by scanning a QR code, and attendance records can be viewed/exported in real time.

**Main idea:** make signing attendance easier and faster than paper (no passing sheets/manual counting; students check in in seconds from their phone). Security checks should stay lightweight so the demo remains easier than paper.

## Current demo layout (working dir: repo root `/home/syndicate/rand-projecktz`)

- `qr-attendance-demo/` — demo system root (this project)
  - `AGENTS.md` — this file
  - `docs/` — notes, decisions, copied excerpts from the source plan if needed
  - `server/` — backend API/service (to be implemented)
  - `ui/` — web UI (organizer dashboard + attendee check-in page)
  - `db/` — schema/migrations/seed data (as applicable)

> The source planning PDF lives at `/home/syndicate/Documents/qr-attendance-register-plan.pdf`. When requirements are ambiguous, consult it and record decisions in `qr-attendance-demo/docs/`.

## MVP scope (from plan)

- Organizer auth: sign up/login, manage own sessions.
- Session management: create/edit/close sessions (name, date/time, location/class, check-in window).
- QR check-in: generate a session QR code; attendees scan it and submit from a mobile browser.
- Attendance register: live attendee list, timestamps, status (present/late), duplicate prevention.
- Export: CSV (and optionally Excel) export per session.
- Basic admin view: session history, attendance counts, simple audit trail.

## POC decisions (simplified)

- **Primary use case:** Kenyan university demo (e.g., Co-operative University of Kenya) — convenience/ease-of-use POC, *not* high-assurance proof of attendance.
- **Attendee identity:** full name + student registration number (unique per session).
- **Location verification (Option D):** coarse "presence in area" check. Lecturer captures session location at "Open session"; student check-in requests browser geolocation at submit. Default radius 100–150m (configurable; 500m too wide for campus). Accept with GPS-accuracy tolerance; never silently fail tech issues.
- **QR rotation (30s):** QR token rotates every 30 seconds; accept current/previous token for a 90-second grace window to handle slow networks. Stops screenshot sharing but **not** live relay within 90s.
- **Fallback (must-have):** logged lecturer manual override/check-in (student ID + reason + actor + timestamp) for denied location, GPS drift, no data, or no smartphone.
- **Privacy (Kenya DPA 2019):** plain-language consent before location use; collect minimum data (name, reg no., timestamp, present/late, pass/fail, coarse distance/accuracy band). Do not store raw GPS tracks. Define retention/access.

## Key flows

1. **Organizer:** log in → create session → display/print QR → monitor live check-ins → close session → export register.
2. **Attendee:** scan QR → open check-in page → enter required identity (per policy: name/ID/email, etc.) → submit → confirmation.
3. **Admin/Owner (optional in MVP):** manage users, review logs, configure rules.

## Architecture (target)

- **Frontend:** responsive web app (organizer dashboard + attendee check-in page).
- **Backend API:** auth, session CRUD, QR token generation/validation, attendance recording, exports.
- **Database:** relational DB (PostgreSQL preferred; SQLite acceptable for small/local demo).
- **Hosting/deploy:** single deployable app + managed DB is fine for demos; HTTPS required if using camera/geolocation features.

Data flow (high level):
- Organizer Dashboard ↔ API ↔ DB
- Attendee scans QR → Check-in Page → validate token/rules → record attendance

## Suggested default stack (fast path)

- **Next.js (TypeScript)** for UI + API routes/server actions (or separate `ui/` + `server/` if preferred).
- **PostgreSQL** (SQLite for quick local demo only).
- **Prisma or Drizzle** for schema/migrations (pick one and document it in `docs/`).
- **Auth:** Auth.js/NextAuth or a managed provider (Supabase/Auth0) depending on demo needs.
- **QR:** `qrcode` / `react-qr-code` (or equivalent).
- Deploy targets (examples): Vercel/Fly.io/Render + managed Postgres, or Docker for self-hosting.

Alternatives mentioned in the plan:
- Supabase (Auth + Postgres + RLS) + lightweight frontend.
- Python stack: FastAPI + React/Vue + PostgreSQL.

## Data model (initial)

Implement these core tables (adapt names/types to the chosen ORM):

- `users`: id, name, email, password_hash/SSO, role, created_at
- `sessions`: id, owner_id, title, type, starts_at, ends_at, checkin_open_at, checkin_close_at, location_label, status, settings_json
- `qr_tokens`: id, session_id, token, expires_at, active, created_at (supports rotating QR)
- `attendees`: id, session_id, full_name, identifier, email?, created_at
- `checkins`: id, session_id, attendee_id, checked_in_at, method, ip_hash, user_agent, device_fingerprint_hash?, lat?, lng?, status, flag
- `audit_logs`: id, actor_id, session_id?, action, metadata_json, created_at

## QR & integrity rules (demo defaults)

- QR payload should be a **short URL containing a signed/random session token** (not the raw session ID).
- **30s rotation / 90s grace:** rotate token every 30s; server accepts current or previous token within a 90s grace window (slow-network tolerance). Show countdown on organizer QR screen.
- Server must validate: token exists, active, not expired, session open, and (when enabled) location passes.
- **Location (Option D, coarse):** capture organizer lat/lng at session open. On check-in, request browser geolocation once and verify `distance <= radius + accuracy_buffer` (default radius 100–150m, configurable). Store pass/fail + coarse distance/accuracy band; do not store raw GPS tracks.
- Prevent duplicates using a unique constraint per session on attendee identifier (student reg number).
- Mark **late** by comparing `checked_in_at` to session start/check-in window.
- **Fallbacks:** if location denied/unavailable/GPS weak, do not silently fail—show clear message and allow lecturer logged manual override (ID + reason + actor + timestamp).
- **Integrity limits (be explicit):** rotation blocks screenshot sharing but not live relay within 90s; geofence proves "near venue", not "in class"; on-campus buddy check-ins remain possible. Use as convenience/POC signal, not official exam-eligibility proof.

## Implementation phases (suggested)

1. **Discovery & decisions** — confirm use case, identity fields/source, integrity level, roles/export/retention/privacy; record in `docs/`.
2. **Foundation** — repo scaffolding, lint/test setup, env config, DB schema+migrations, auth + RBAC, base layout/nav/error handling.
3. **Session & QR core** — session CRUD + lifecycle (draft/open/closed), QR token generation + check-in URL, organizer QR display (with optional refresh), session settings (window, late threshold, required fields).
4. **Attendee check-in** — mobile-friendly check-in page, validation/submission, server token/rule validation, clear errors for duplicate/closed/expired, confirmation (optional email receipt).
5. **Register, export, admin** — live attendance table (filters/search), manual overrides with audit log, CSV export + summary metrics, basic dashboard.
6. **Hardening & launch/demo** — HTTPS/CSRF/session protections, rate limiting, input validation, hashed IP/device metadata, privacy minimization + retention notes, tests (see below), staging/backups/secrets/monitoring as needed, run a pilot.

## Testing checklist (minimum)

- Valid QR check-in succeeds and records timestamp.
- Expired/closed/invalid token is rejected.
- Duplicate check-in blocked or handled per policy.
- Late check-ins marked correctly across time zones (store UTC; display configured local time).
- Unauthorized users cannot view/edit others’ sessions.
- Export matches on-screen register.
- Mobile browser QR scan flow works on iOS/Android.

## Risks to call out

- Proxy attendance / QR sharing → prefer rotating QR, short TTL, geofence, or roster/SSO.
- Poor connectivity → lightweight page, retry-safe submission, clear error states.
- Privacy/compliance → minimize PII, restrict access, define retention/deletion.
- Identity ambiguity → require a stable unique identifier when possible.
- Time zone errors → UTC in DB, local display rules documented.

## Open decisions (remaining)

1. Deployment preference: self-hosted, Docker, or managed cloud (local demo default: run locally).
2. Scale target for demo: typical class size/sessions (e.g., 50–200 students).
3. Location-denied policy: flag for lecturer review vs allow with "unverified location" status.
4. Session location source: lecturer device GPS at open (recommended) vs manually entered coordinates.
5. Tech preference: confirm default Next.js (TypeScript) + SQLite/Prisma for POC.

## Agent instructions (how to work in this repo)

- Prefer small, reviewable changes; update `docs/` when you make architectural or policy decisions.
- Do not commit secrets; use environment variables and document required vars in `docs/` or a local-only `.env.example` pattern if added later.
- Keep attendee data handling privacy-aware (minimum fields, hashed metadata where noted).
- For any change affecting check-in rules, QR validation, or exports, add/update tests covering the checklist above.
- If you need the original plan text, read `/home/syndicate/Documents/qr-attendance-register-plan.pdf` (or copy relevant sections into `qr-attendance-demo/docs/` with a note).

## Commands (fill in once scaffolding exists)

Document the real commands here after setup, for example:

- Install: `...`
- Dev (UI): `...`
- Dev (API/server): `...`
- DB migrate/seed: `...`
- Test: `...`
- Lint/format: `...`
