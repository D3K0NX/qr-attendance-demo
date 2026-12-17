# Demo Decisions

## Locked (POC)
- **Goal:** Make attendance easier/faster than paper (Kenyan university demo, e.g., Co-operative University of Kenya). Convenience POC, not high-assurance proof.
- **Stack:** Next.js (TypeScript, App Router) + Prisma + SQLite. Local run.
- **Auth:** Lecturer email/password, cookie session.
- **Attendee identity:** Full name + student registration number. Unique per session.
- **Location (Option D):** Lecturer captures location at session open. Student browser geolocation requested at submit only. Default radius 150m (configurable 50–500m). Accept when `distance <= radius + accuracy` (accuracy capped). Store pass/fail + coarse distance/accuracy band; no raw student GPS tracks.
- **QR:** Random token URL; rotates every 30s; previous token accepted for 90s grace. Countdown shown.
- **Fallback:** Manual lecturer override/check-in (reg no + reason + actor + timestamp). Never silently mark absent on tech failure.
- **Privacy:** Plain-language consent before location use; minimal data; retention/access defined in docs.
- **Timestamps:** UTC in DB; local display in UI.

## Remaining choices
- Location denied policy default: record as `unverified` (allowed with warning) + lecturer review; configurable to strict.
- Scale target: 50–200 students per class.
