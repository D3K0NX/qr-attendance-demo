import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { createSessionCookie } from '@/lib/auth';
import { bad, json } from '@/lib/http';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = String(body?.name || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  if (!name || !email || password.length < 8) return bad('Name, valid email, and password (8+ chars) are required.');
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return bad('An account with this email already exists.', 409);
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { name, email, passwordHash, role: 'lecturer' } });
  await createSessionCookie(user.id);
  return json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
}
