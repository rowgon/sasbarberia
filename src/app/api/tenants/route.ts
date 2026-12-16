import { NextResponse } from 'next/server';
import { getDB, saveDB, type TenantPlanTier, type TenantRecord, type TenantStatus } from '@/lib/db';
import { DEFAULT_ENABLED_MODULES, type SaaSModuleId } from '@/lib/modules';

const PLAN_PRICES: Record<TenantPlanTier, number> = {
  basic: 499,
  pro: 1199,
  premium: 2499,
};

interface CreateTenantBody {
  name: string;
  owner: string;
  email?: string;
  city?: string;
  plan?: TenantPlanTier;
  enabledModules?: Partial<Record<SaaSModuleId, boolean>>;
}

interface UpdateTenantBody {
  id: string;
  plan?: TenantPlanTier;
  status?: TenantStatus;
  enabledModules?: Partial<Record<SaaSModuleId, boolean>>;
}

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.tenants);
}

export async function POST(req: Request) {
  const db = getDB();
  const body = (await req.json()) as CreateTenantBody;
  if (!body.name?.trim() || !body.owner?.trim()) {
    return NextResponse.json({ error: 'Name and owner are required' }, { status: 400 });
  }

  const plan: TenantPlanTier = body.plan ?? 'pro';
  const created: TenantRecord = {
    id: `tenant-${Date.now()}`,
    name: body.name.trim(),
    owner: body.owner.trim(),
    email: body.email?.trim() || 'admin@nueva-barberia.example',
    city: body.city?.trim() || 'CDMX',
    plan,
    status: 'active',
    branchesCount: 1,
    employeesCount: 3,
    monthlyFee: PLAN_PRICES[plan],
    appointmentsMonth: 0,
    createdAt: new Date().toISOString().slice(0, 10),
    enabledModules: { ...DEFAULT_ENABLED_MODULES, ...(body.enabledModules ?? {}) },
  };

  db.tenants.unshift(created);
  saveDB();
  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(req: Request) {
  const db = getDB();
  const body = (await req.json()) as UpdateTenantBody;
  const idx = db.tenants.findIndex((t) => t.id === body.id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  }

  const current = db.tenants[idx];
  const nextPlan = body.plan ?? current.plan;
  const nextStatus = body.status ?? current.status;
  const updated: TenantRecord = {
    ...current,
    plan: nextPlan,
    status: nextStatus,
    monthlyFee: nextStatus === 'active' ? PLAN_PRICES[nextPlan] : 0,
    enabledModules: {
      ...DEFAULT_ENABLED_MODULES,
      ...(current.enabledModules ?? {}),
      ...(body.enabledModules ?? {}),
    },
  };

  db.tenants[idx] = updated;
  saveDB();
  return NextResponse.json(updated);
}
