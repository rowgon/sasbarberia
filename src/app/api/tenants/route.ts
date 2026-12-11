import { NextResponse } from 'next/server';
import { getDB } from '@/lib/db';
import type { Branch } from '@/types/barberos';

interface CreateBranchBody {
  name: string;
  address: string;
  phone: string;
  openHours: string;
}

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.branches.map((b) => ({
    id: b.id,
    name: b.name,
    address: b.address,
    phone: b.phone,
    openHours: b.openHours,
  })));
}

export async function POST(req: Request) {
  const db = getDB();
  const body = (await req.json()) as CreateBranchBody;
  const newBranch: Branch = {
    id: 'centro' as const,
    lat: 19.4184,
    lng: -99.1618,
    geofenceRadiusM: 120,
    ...body,
  };
  db.branches.push(newBranch);
  return NextResponse.json(newBranch, { status: 201 });
}
