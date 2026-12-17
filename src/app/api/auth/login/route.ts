import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { createSessionCookie } from '@/lib/auth';
import { bad, json } from '@/lib/http';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  if (!email || !password) return bad('Email and password are required.');
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return bad('Invalid email or password.', 401);
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return bad('Invalid email or password.', 401);
  await createSessionCookie(user.id);
  return json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
}
