import { NextResponse } from 'next/server';
import { getDB, saveDB } from '@/lib/db';
import { DEFAULT_ENABLED_MODULES, type SaaSModuleId } from '@/lib/modules';

export async function GET(req: Request) {
  const db = getDB();
  const url = new URL(req.url);
  const tenantId = url.searchParams.get('tenantId');
  const globalModules = { ...DEFAULT_ENABLED_MODULES, ...(db.enabledModules ?? {}) };

  if (tenantId) {
    const tenant = db.tenants.find((t) => t.id === tenantId);
    if (tenant) {
      const tenantMods = { ...DEFAULT_ENABLED_MODULES, ...(tenant.enabledModules ?? {}) };
      const effective = { ...DEFAULT_ENABLED_MODULES };
      (Object.keys(DEFAULT_ENABLED_MODULES) as SaaSModuleId[]).forEach((modId) => {
        effective[modId] = globalModules[modId] !== false && tenantMods[modId] !== false;
      });
      return NextResponse.json(effective);
    }
  }

  return NextResponse.json(globalModules);
}

export async function PATCH(req: Request) {
  const db = getDB();
  const body = (await req.json()) as
    | (Partial<Record<SaaSModuleId, boolean>> & { tenantId?: string; modules?: Partial<Record<SaaSModuleId, boolean>> })
    | undefined;

  if (!body) {
    return NextResponse.json(db.enabledModules ?? DEFAULT_ENABLED_MODULES);
  }

  const { tenantId, modules, ...directPatch } = body;
  const patch = (modules ?? directPatch) as Partial<Record<SaaSModuleId, boolean>>;

  if (tenantId) {
    const idx = db.tenants.findIndex((t) => t.id === tenantId);
    if (idx === -1) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }
    const current = db.tenants[idx];
    const nextTenantMods: Record<SaaSModuleId, boolean> = {
      ...DEFAULT_ENABLED_MODULES,
      ...(current.enabledModules ?? {}),
      ...patch,
    };
    db.tenants[idx] = { ...current, enabledModules: nextTenantMods };
    saveDB();
    return NextResponse.json(nextTenantMods);
  }

  db.enabledModules = {
    ...(db.enabledModules ?? DEFAULT_ENABLED_MODULES),
    ...patch,
  };
  saveDB();
  return NextResponse.json(db.enabledModules);
}
