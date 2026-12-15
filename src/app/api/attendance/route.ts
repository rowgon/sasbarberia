import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDB, saveDB } from '@/lib/db';
import { haversineMeters } from '@/lib/geo';

interface AttendancePostBody {
  barberId: string;
  branchId: string;
  action: 'in' | 'out' | 'break';
  method: 'pin' | 'qr';
  pin?: string;
  lat?: number;
  lng?: number;
}

const BARBER_PINS: Record<string, string> = {
  'barber-mateo': '1234',
  'barber-carlos': '2345',
  'barber-diego': '3456',
  'barber-alejandro': '4567',
};

export async function GET() {
  if (prisma) {
    const rows = await prisma.attendanceRecord.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return NextResponse.json(rows);
  }
  const db = getDB();
  return NextResponse.json(db.attendance);
}

export async function POST(req: Request) {
  const body = (await req.json()) as AttendancePostBody;
  const { barberId, branchId, action, method, pin, lat, lng } = body;

  if (!barberId || !branchId || !action || !method) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { error: 'GPS coordinates are required to clock in/out' },
      { status: 403 }
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const nowTime = new Date().toTimeString().slice(0, 5);

  if (prisma) {
    const [branch, barber] = await Promise.all([
      prisma.branch.findUnique({ where: { id: branchId } }),
      prisma.barber.findUnique({ where: { id: barberId } }),
    ]);

    if (!branch || !barber) {
      return NextResponse.json({ error: 'Branch or barber not found' }, { status: 404 });
    }

    if (method === 'pin' && barber.pin !== (pin ?? '').trim()) {
      return NextResponse.json({ error: 'Invalid barber PIN' }, { status: 401 });
    }

    const distanceM = haversineMeters(lat, lng, branch.lat, branch.lng);
    if (distanceM > branch.geofenceRadiusM) {
      return NextResponse.json(
        {
          error: `Outside authorized GPS geofence (${distanceM} m > ${branch.geofenceRadiusM} m)`,
          distanceM,
          maxRadiusM: branch.geofenceRadiusM,
        },
        { status: 403 }
      );
    }

    const nextStatus = action === 'in' ? 'available' : action === 'break' ? 'break' : 'off';
    await prisma.barber.update({
      where: { id: barber.id },
      data: { status: nextStatus },
    });

    const existing = await prisma.attendanceRecord.findFirst({
      where: { barberId: barber.id, date: todayIso },
    });

    let record;
    if (!existing) {
      record = await prisma.attendanceRecord.create({
        data: {
          id: `att-${Date.now()}`,
          barberId: barber.id,
          barberName: barber.name,
          branchId: branch.id,
          date: todayIso,
          checkIn: nowTime,
          status: 'present',
          lat,
          lng,
          distanceM,
          gpsVerified: true,
          method,
        },
      });
    } else if (action === 'out') {
      record = await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: { checkOut: nowTime, lat, lng, distanceM, gpsVerified: true, method },
      });
    } else {
      record = existing;
    }

    return NextResponse.json({ ok: true, distanceM, record }, { status: 201 });
  }

  // Fallback ServerDB mode
  const db = getDB();
  const branch = db.branches.find((b) => b.id === branchId);
  const barber = db.barbers.find((b) => b.id === barberId);

  if (!branch || !barber) {
    return NextResponse.json({ error: 'Branch or barber not found' }, { status: 404 });
  }

  if (method === 'pin' && (BARBER_PINS[barber.id] ?? '1234') !== (pin ?? '').trim()) {
    return NextResponse.json({ error: 'Invalid barber PIN' }, { status: 401 });
  }

  const distanceM = haversineMeters(lat, lng, branch.lat, branch.lng);
  if (distanceM > branch.geofenceRadiusM) {
    return NextResponse.json(
      {
        error: `Outside authorized GPS geofence (${distanceM} m > ${branch.geofenceRadiusM} m)`,
        distanceM,
        maxRadiusM: branch.geofenceRadiusM,
      },
      { status: 403 }
    );
  }

  barber.status = action === 'in' ? 'available' : action === 'break' ? 'break' : 'off';
  const existing = db.attendance.find((r) => r.barberId === barber.id && r.date === todayIso);
  let record = existing;
  if (!existing) {
    record = {
      id: `att-${Date.now()}`,
      barberId: barber.id,
      barberName: barber.name,
      branchId: branch.id,
      date: todayIso,
      checkIn: nowTime,
      status: 'present',
      lat,
      lng,
      distanceM,
      gpsVerified: true,
      method,
    };
    db.attendance.unshift(record);
  } else if (action === 'out') {
    existing.checkOut = nowTime;
    existing.lat = lat;
    existing.lng = lng;
    existing.distanceM = distanceM;
    existing.gpsVerified = true;
    existing.method = method;
  }

  saveDB();
  return NextResponse.json({ ok: true, distanceM, record }, { status: 201 });
}
