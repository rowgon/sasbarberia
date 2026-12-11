import { NextResponse } from 'next/server';
import { getDB } from '@/lib/db';
import type { Barber } from '@/types/barberos';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.barbers);
}

export async function POST(req: Request) {
  const db = getDB();
  const body = (await req.json()) as Omit<Barber, 'id'>;
  const newBarber: Barber = {
    id: `barber-${Date.now()}`,
    ...body,
  };
  db.barbers.push(newBarber);
  return NextResponse.json(newBarber, { status: 201 });
}

export async function PUT(req: Request) {
  const db = getDB();
  const { id, ...patch } = (await req.json()) as { id: string } & Partial<Barber>;
  db.barbers = db.barbers.map((b) => (b.id === id ? { ...b, ...patch } : b));
  return NextResponse.json({ ok: true });
}
