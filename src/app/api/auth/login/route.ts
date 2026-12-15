import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { authenticateUser, type UserRole } from '@/types/auth';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/session';

export async function POST(req: Request) {
  const { email, password } = (await req.json()) as { email?: string; password?: string };
  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
  }

  let user = null;

  if (prisma) {
    const dbUser = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (dbUser && (await bcrypt.compare(password, dbUser.passwordHash))) {
      user = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        role: dbUser.role as UserRole,
        branchId: dbUser.branchId ?? undefined,
        barberId: dbUser.barberId ?? undefined,
      };
    }
  } else {
    user = authenticateUser(email.trim(), password);
  }

  if (!user) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  const token = await signSessionToken(user);
  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
