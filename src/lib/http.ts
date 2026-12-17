import { NextResponse } from 'next/server';

export function json(data: unknown, status = 200) { return NextResponse.json(data, { status }); }
export function bad(message: string, status = 400, extra?: Record<string, unknown>) { return json({ ok: false, error: message, ...extra }, status); }

export function getClientIp(req: Request) {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0] || req.headers.get('x-real-ip') || 'unknown').trim();
}

export async function hashText(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
