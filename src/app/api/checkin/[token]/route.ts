import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { bad, json, getClientIp, hashText } from '@/lib/http';
import { validateToken } from '@/lib/tokens';
import { isLate } from '@/lib/time';
import { isWithinRadius, normalizeAccuracy } from '@/lib/geo';

const hits = new Map<string, { count: number; resetAt: number }>();
function rateLimit(key: string, limit = 20, windowMs = 60_000) {
  const now = Date.now();
  const cur = hits.get(key);
  if (!cur || cur.resetAt < now) { hits.set(key, { count: 1, resetAt: now + windowMs }); return true; }
  if (cur.count >= limit) return false;
  cur.count++; return true;
}

function cleanRegNo(v: string) {
  return v.trim().toUpperCase().replace(/\s+/g, ' ');
}

export async function GET(_req: NextRequest, { params }: { params: { token: string } }) {
  const v = await validateToken(null, params.token);
  if (!v.ok) return bad(v.reason, 400);
  const s = v.row.session;
  if (s.status !== 'open') return bad('This session is not open for check-in.', 400);
  return json({
    ok: true,
    session: {
      id: s.id,
      title: s.title,
      unitCode: s.unitCode,
      venue: s.venue,
      startsAt: s.startsAt,
      lateAfterMin: s.lateAfterMin,
      radiusM: s.radiusM,
      locationRequired: s.latitude != null && s.longitude != null,
    },
  });
}

export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  const ip = getClientIp(req);
  if (!rateLimit(`checkin:${ip}`)) return bad('Too many attempts. Please wait a minute and try again.', 429);

  const v = await validateToken(null, params.token);
  if (!v.ok) return bad(v.reason, 400);
  const session = v.row.session;
  if (session.status !== 'open') return bad('This session is not open for check-in.', 400);

  const body = await req.json().catch(() => null);
  const fullName = String(body?.fullName || '').trim();
  const regNumber = cleanRegNo(String(body?.regNumber || ''));
  const locationConsent = Boolean(body?.locationConsent);
  const lat = body?.latitude == null ? null : Number(body.latitude);
  const lng = body?.longitude == null ? null : Number(body.longitude);
  const accuracyMRaw = body?.accuracyM == null ? null : Number(body.accuracyM);
  const locationDenied = Boolean(body?.locationDenied);

  if (!fullName || fullName.length < 2) return bad('Please enter your full name.');
  if (!regNumber || regNumber.length < 3) return bad('Please enter your registration number.');
  if (fullName.length > 100 || regNumber.length > 50) return bad('Name or registration number is too long.');

  const existing = await prisma.checkin.findUnique({ where: { sessionId_regNumber: { sessionId: session.id, regNumber } } });
  if (existing) return bad('This registration number has already checked in for this session.', 409, { code: 'DUPLICATE' });

  let verification = 'unverified';
  let distanceM: number | null = null;
  let accuracyM: number | null = null;
  let locationNote: string | null = null;

  const sessionHasLocation = session.latitude != null && session.longitude != null;
  if (sessionHasLocation) {
    if (lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)) {
      const result = isWithinRadius({
        sessionLat: session.latitude!, sessionLng: session.longitude!,
        studentLat: lat, studentLng: lng,
        radiusM: session.radiusM, accuracyM: accuracyMRaw,
      });
      distanceM = result.distanceM;
      accuracyM = result.accuracyM;
      if (result.ok) {
        verification = 'verified';
        locationNote = `Within radius (${result.distanceM}m <= ${result.allowedM}m allowed incl. accuracy)`;
      } else {
        // Outside radius - reject (lecturer can manually override). This is clearer than silently accepting.
        return bad(`You appear to be outside the allowed check-in area (${result.distanceM}m away; allowed ${result.allowedM}m). If this is wrong (GPS issue), ask your lecturer for manual check-in.`, 403, {
          code: 'OUTSIDE_RADIUS', distanceM: result.distanceM, allowedM: result.allowedM,
        });
      }
    } else if (locationDenied || !locationConsent) {
      // Default policy: allow as unverified for review (keeps attendance easy; lecturer can review/override)
      verification = 'location_denied';
      locationNote = locationDenied ? 'Student could not share location (denied/unavailable).' : 'Location consent not given.';
    } else {
      verification = 'unverified';
      locationNote = 'No location coordinates provided.';
    }
  } else {
    verification = 'unverified';
    locationNote = 'Session location not set by lecturer.';
  }

  const now = new Date();
  const status = isLate(now, session.startsAt, session.lateAfterMin) ? 'late' : 'present';
  const ua = req.headers.get('user-agent') || '';
  const ipHash = await hashText(ip + '|' + (process.env.AUTH_SECRET || 'dev-secret'));

  try {
    const checkin = await prisma.checkin.create({
      data: {
        sessionId: session.id,
        fullName,
        regNumber,
        checkedInAt: now,
        status,
        verification,
        distanceM,
        accuracyM,
        locationNote,
        ipHash,
        userAgent: ua.slice(0, 300),
      },
    });
    return json({ ok: true, checkin: { id: checkin.id, status, verification, checkedInAt: checkin.checkedInAt, fullName, regNumber }, message: status === 'late' ? 'Check-in recorded (marked late).' : 'Check-in recorded successfully.' });
  } catch (e: any) {
    if (String(e?.message || '').includes('Unique constraint')) {
      return bad('This registration number has already checked in for this session.', 409, { code: 'DUPLICATE' });
    }
    return bad('Failed to record check-in. Please try again.', 500);
  }
}
