export function nowUtc() { return new Date(); }

export function isLate(checkIn: Date, startsAt: Date, lateAfterMin: number) {
  return checkIn.getTime() > startsAt.getTime() + lateAfterMin * 60 * 1000;
}

export function fmtLocal(d: Date | string | null | undefined) {
  if (!d) return '-';
  const dt = typeof d === 'string' ? new Date(d) : d;
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short' }).format(dt);
}

export function toInputLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return `${local.getFullYear()}-${pad(local.getMonth()+1)}-${pad(local.getDate())}T${pad(local.getHours())}:${pad(local.getMinutes())}`;
}
