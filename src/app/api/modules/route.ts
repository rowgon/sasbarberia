import { NextResponse } from 'next/server';
import { getDB, saveDB } from '@/lib/db';
import { DEFAULT_ENABLED_MODULES, type SaaSModuleId } from '@/lib/modules';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.enabledModules ?? DEFAULT_ENABLED_MODULES);
}

export async function PATCH(req: Request) {
  const db = getDB();
  const patch = (await req.json()) as Partial<Record<SaaSModuleId, boolean>>;
  db.enabledModules = {
    ...(db.enabledModules ?? DEFAULT_ENABLED_MODULES),
    ...patch,
  };
  saveDB();
  return NextResponse.json(db.enabledModules);
}
