export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function normalizeAccuracy(m?: number | null): number {
  if (m == null || Number.isNaN(m) || m < 0) return 0;
  return Math.min(m, 200); // cap absurd/low-trust accuracy claims
}

export function isWithinRadius(params: { sessionLat: number; sessionLng: number; studentLat: number; studentLng: number; radiusM: number; accuracyM?: number | null; }) {
  const d = distanceMeters(params.sessionLat, params.sessionLng, params.studentLat, params.studentLng);
  const acc = normalizeAccuracy(params.accuracyM);
  const allowed = params.radiusM + acc;
  return { ok: d <= allowed, distanceM: Math.round(d), accuracyM: Math.round(acc), allowedM: Math.round(allowed) };
}
