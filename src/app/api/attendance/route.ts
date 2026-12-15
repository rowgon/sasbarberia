import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDB, saveDB } from '@/lib/db';
import { haversineMeters } from '@/lib/geo';
import { isValidBranchQrToken } from '@/lib/qrToken';

interface AttendancePostBody {
  barberId: string;
  branchId: string;
  action: 'in' | 'out' | 'break';
  method: 'pin' | 'qr';
  pin?: string;
  qrToken?: string;
  deviceId?: string;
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
  const { barberId, branchId, action, method, pin, qrToken, deviceId, lat, lng } = body;

  if (!barberId || !branchId || !action || !method) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return NextResponse.json(
      { error: 'Ubicación GPS requerida para registrar asistencia.' },
      { status: 403 }
    );
  }

  if (method === 'qr' && qrToken && !isValidBranchQrToken(branchId, qrToken)) {
    return NextResponse.json(
      { error: 'Código QR expirado o inválido para esta sucursal. Escanea el QR actual en recepción.' },
      { status: 401 }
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
      return NextResponse.json({ error: 'Sucursal o barbero no encontrado' }, { status: 404 });
    }

    if (method === 'pin' && barber.pin !== (pin ?? '').trim()) {
      return NextResponse.json({ error: 'PIN personal incorrecto' }, { status: 401 });
    }

    // Same-device anti-buddy-punching check
    if (deviceId) {
      const deviceUsedByOther = await prisma.attendanceRecord.findFirst({
        where: {
          date: todayIso,
          deviceId,
          barberId: { not: barber.id },
        },
      });
      if (deviceUsedByOther) {
        return NextResponse.json(
          {
            error: `Bloqueo anti-trampa: este dispositivo ya registró la asistencia de ${deviceUsedByOther.barberName} hoy. Cada barbero debe checar desde su propio teléfono.`,
          },
          { status: 403 }
        );
      }
    }

    const distanceM = haversineMeters(lat, lng, branch.lat, branch.lng);
    if (distanceM > branch.geofenceRadiusM) {
      return NextResponse.json(
        {
          error: `No te encuentras en el local (${distanceM} m de ${branch.name}; máximo ${branch.geofenceRadiusM} m).`,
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
          deviceId: deviceId || null,
        },
      });
    } else if (action === 'out') {
      record = await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: {
          checkOut: nowTime,
          lat,
          lng,
          distanceM,
          gpsVerified: true,
          method,
          deviceId: deviceId || existing.deviceId,
        },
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
    return NextResponse.json({ error: 'Sucursal o barbero no encontrado' }, { status: 404 });
  }

  if (method === 'pin' && (BARBER_PINS[barber.id] ?? '1234') !== (pin ?? '').trim()) {
    return NextResponse.json({ error: 'PIN personal incorrecto' }, { status: 401 });
  }

  if (deviceId) {
    const deviceUsedByOther = db.attendance.find(
      (r) => r.date === todayIso && r.deviceId === deviceId && r.barberId !== barber.id
    );
    if (deviceUsedByOther) {
      return NextResponse.json(
        {
          error: `Bloqueo anti-trampa: este dispositivo ya registró la asistencia de ${deviceUsedByOther.barberName} hoy. Cada barbero debe checar desde su propio teléfono.`,
        },
        { status: 403 }
      );
    }
  }

  const distanceM = haversineMeters(lat, lng, branch.lat, branch.lng);
  if (distanceM > branch.geofenceRadiusM) {
    return NextResponse.json(
      {
        error: `No te encuentras en el local (${distanceM} m de ${branch.name}; máximo ${branch.geofenceRadiusM} m).`,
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
      deviceId,
    };
    db.attendance.unshift(record);
  } else if (action === 'out') {
    existing.checkOut = nowTime;
    existing.lat = lat;
    existing.lng = lng;
    existing.distanceM = distanceM;
    existing.gpsVerified = true;
    existing.method = method;
    if (deviceId) existing.deviceId = deviceId;
  }

  saveDB();
  return NextResponse.json({ ok: true, distanceM, record }, { status: 201 });
}
