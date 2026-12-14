import { NextResponse } from 'next/server';
import { getDB, saveDB } from '@/lib/db';
import { hasBarberTimeConflict } from '@/lib/bookingAvailability';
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

  const conflict = hasBarberTimeConflict(db.appointments, {
    branchId: body.branchId,
    barberId: body.barberId,
    date: body.date,
    time: body.time,
    durationMin: body.durationMin || 30,
  });

  if (conflict) {
    return NextResponse.json(
      { error: 'Barber already has an overlapping appointment at this time' },
      { status: 409 }
    );
  }

  const newApt: Appointment = {
    id: `apt-${Date.now()}`,
    ...body,
  };
  db.appointments.push(newApt);
  saveDB();
  return NextResponse.json(newApt, { status: 201 });
}

export async function PUT(req: Request) {
  const db = getDB();
  const { id, status } = (await req.json()) as { id: string; status: Appointment['status'] };
  db.appointments = db.appointments.map((a) =>
    a.id === id ? { ...a, status } : a
  );
  saveDB();
  return NextResponse.json({ ok: true });
}
