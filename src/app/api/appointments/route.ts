import { NextResponse } from 'next/server';
import { getDB } from '@/lib/db';
import type { Appointment } from '@/types/barberos';

export async function GET(req: Request) {
  const db = getDB();
  const { searchParams } = new URL(req.url);
  const branchId = searchParams.get('branchId');
  const status = searchParams.get('status');

  let result = db.appointments;
  if (branchId) result = result.filter((a) => a.branchId === branchId);
  if (status) result = result.filter((a) => a.status === status);
  return NextResponse.json(result);
}

export async function POST(req: Request) {
  const db = getDB();
  const body = (await req.json()) as Omit<Appointment, 'id'>;
  const newApt: Appointment = {
    id: `apt-${Date.now()}`,
    ...body,
  };
  db.appointments.push(newApt);
  return NextResponse.json(newApt, { status: 201 });
}

export async function PUT(req: Request) {
  const db = getDB();
  const { id, status } = (await req.json()) as { id: string; status: Appointment['status'] };
  db.appointments = db.appointments.map((a) =>
    a.id === id ? { ...a, status } : a
  );
  return NextResponse.json({ ok: true });
}
