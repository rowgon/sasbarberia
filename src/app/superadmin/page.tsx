'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Layers,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import { DEFAULT_ENABLED_MODULES, SAAS_MODULES, type SaaSModuleId } from '@/lib/modules';
import { Badge, Button, Card, DataTable, Input, KpiCard, Modal, Select } from '@/components/ui';
import type { DataTableColumn } from '@/components/ui';

type PlanTier = 'basic' | 'pro' | 'premium';
type TenantStatus = 'active' | 'trial' | 'suspended';
type SuperadminTab = 'tenants' | 'modules' | 'billing' | 'plans' | 'audit';

interface TenantRecord {
  id: string;
  name: string;
  owner: string;
  email: string;
  city: string;
  plan: PlanTier;
  status: TenantStatus;
  branchesCount: number;
  employeesCount: number;
  monthlyFee: number;
  appointmentsMonth: number;
  createdAt: string;
  enabledModules?: Record<SaaSModuleId, boolean>;
}

interface InvoiceRecord {
  id: string;
  tenantName: string;
  plan: PlanTier;
  amount: number;
  method: 'Mercado Pago' | 'Stripe' | 'SPEI';
  date: string;
  status: 'paid' | 'pending' | 'failed';
}

interface PlanConfig {
  tier: PlanTier;
  name: string;
  priceMxn: number;
  maxBranches: number;
  maxStaff: number;
  gpsKiosk: boolean;
  whatsappLimit: string;
}

interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  severity: 'info' | 'warning' | 'danger';
}

const INITIAL_PLANS: PlanConfig[] = [
  {
    tier: 'basic',
    name: 'Básico',
    priceMxn: 499,
    maxBranches: 1,
    maxStaff: 5,
    gpsKiosk: false,
    whatsappLimit: '100 / mes',
  },
  {
    tier: 'pro',
    name: 'Pro',
    priceMxn: 1199,
    maxBranches: 3,
    maxStaff: 15,
    gpsKiosk: true,
    whatsappLimit: '1,000 / mes',
  },
  {
    tier: 'premium',
    name: 'Premium',
    priceMxn: 2499,
    maxBranches: 99,
    maxStaff: 999,
    gpsKiosk: true,
    whatsappLimit: 'Ilimitado',
  },
];

const INITIAL_TENANTS: TenantRecord[] = [
  {
    id: 'tenant-1',
    name: 'Barbería Clásica Roma',
    owner: 'Mateo Silva',
    email: 'admin@barberiaroma.example',
    city: 'CDMX · Roma Norte',
    plan: 'pro',
    status: 'active',
    branchesCount: 2,
    employeesCount: 8,
    monthlyFee: 1199,
    appointmentsMonth: 412,
    createdAt: '2026-04-12',
  },
  {
    id: 'tenant-2',
    name: 'El Caballero Studio',
    owner: 'Rodrigo Chávez',
    email: 'contacto@elcaballero.example',
    city: 'Monterrey · San Pedro',
    plan: 'premium',
    status: 'active',
    branchesCount: 5,
    employeesCount: 22,
    monthlyFee: 2499,
    appointmentsMonth: 1180,
    createdAt: '2026-02-08',
  },
  {
    id: 'tenant-3',
    name: 'Navaja & Estilo',
    owner: 'Sebastián Mora',
    email: 'hola@navajayestilo.example',
    city: 'Guadalajara · Providencia',
    plan: 'basic',
    status: 'trial',
    branchesCount: 1,
    employeesCount: 3,
    monthlyFee: 0,
    appointmentsMonth: 96,
    createdAt: '2026-11-24',
  },
  {
    id: 'tenant-4',
    name: 'The Grooming Club',
    owner: 'Emiliano Garza',
    email: 'ops@groomingclub.example',
    city: 'CDMX · Polanco',
    plan: 'premium',
    status: 'active',
    branchesCount: 4,
    employeesCount: 16,
    monthlyFee: 2499,
    appointmentsMonth: 890,
    createdAt: '2026-01-19',
  },
  {
    id: 'tenant-5',
    name: 'Barbería Norte 55',
    owner: 'Héctor Paredes',
    email: 'admin@norte55.example',
    city: 'Querétaro · Centro',
    plan: 'basic',
    status: 'suspended',
    branchesCount: 1,
    employeesCount: 4,
    monthlyFee: 499,
    appointmentsMonth: 0,
    createdAt: '2026-06-03',
  },
];

const INITIAL_INVOICES: InvoiceRecord[] = [
  {
    id: 'INV-2026-104',
    tenantName: 'El Caballero Studio',
    plan: 'premium',
    amount: 2499,
    method: 'Stripe',
    date: '2026-12-01',
    status: 'paid',
  },
  {
    id: 'INV-2026-103',
    tenantName: 'The Grooming Club',
    plan: 'premium',
    amount: 2499,
    method: 'Mercado Pago',
    date: '2026-12-01',
    status: 'paid',
  },
  {
    id: 'INV-2026-102',
    tenantName: 'Barbería Clásica Roma',
    plan: 'pro',
    amount: 1199,
    method: 'Mercado Pago',
    date: '2026-12-02',
    status: 'paid',
  },
  {
    id: 'INV-2026-101',
    tenantName: 'Barbería Norte 55',
    plan: 'basic',
    amount: 499,
    method: 'SPEI',
    date: '2026-11-28',
    status: 'failed',
  },
];

const INITIAL_AUDIT: AuditEntry[] = [
  {
    id: 'aud-1',
    timestamp: '2026-12-03 14:10',
    actor: 'superadmin@barberos.app',
    action: 'Suspensión automática por falta de pago',
    target: 'Barbería Norte 55',
    severity: 'danger',
  },
  {
    id: 'aud-2',
    timestamp: '2026-12-02 18:42',
    actor: 'superadmin@barberos.app',
    action: 'Upgrade de plan Básico → Pro',
    target: 'Barbería Clásica Roma',
    severity: 'info',
  },
  {
    id: 'aud-3',
    timestamp: '2026-12-01 09:15',
    actor: 'billing-webhook',
    action: 'Renovación mensual cobrada ($2,499 MXN)',
    target: 'El Caballero Studio',
    severity: 'info',
  },
  {
    id: 'aud-4',
    timestamp: '2026-11-24 11:05',
    actor: 'onboarding-api',
    action: 'Alta de cuenta en periodo de prueba (14 días)',
    target: 'Navaja & Estilo',
    severity: 'warning',
  },
];

export default function SuperadminPage() {
  const { locale, setLocale, formatCurrency } = useLocale();
  const { enabledModules, toggleModule, setAllModules } = useBarberOS();
  const isEs = locale === 'es';

  const [activeTab, setActiveTab] = useState<SuperadminTab>('tenants');
  const [tenants, setTenants] = useState<TenantRecord[]>(INITIAL_TENANTS);

  useEffect(() => {
    fetch('/api/tenants')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: TenantRecord[] | null) => {
        if (Array.isArray(data) && data.length > 0) {
          setTenants(data);
        }
      })
      .catch(() => {
        // Keep fallback seed if API is unavailable
      });
  }, []);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(INITIAL_INVOICES);
  const [plans, setPlans] = useState<PlanConfig[]>(INITIAL_PLANS);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>(INITIAL_AUDIT);

  // Global platform settings
  const [trialDays, setTrialDays] = useState('14');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [autoSuspendDays, setAutoSuspendDays] = useState('5');
  const [notice, setNotice] = useState<string | null>(null);

  // Tenant filters & modals
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | PlanTier>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TenantStatus>('all');
  const [selectedTenant, setSelectedTenant] = useState<TenantRecord | null>(null);
  const [selectedModuleScope, setSelectedModuleScope] = useState<string>('global');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newOwner, setNewOwner] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newPlan, setNewPlan] = useState<PlanTier>('pro');

  const planPriceMap = useMemo(() => {
    const map: Record<PlanTier, number> = { basic: 499, pro: 1199, premium: 2499 };
    for (const p of plans) map[p.tier] = p.priceMxn;
    return map;
  }, [plans]);

  const appendAudit = (action: string, target: string, severity: AuditEntry['severity'] = 'info') => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: 'superadmin@barberos.app',
        action,
        target,
        severity,
      },
      ...prev,
    ]);
  };

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((item) => {
      if (planFilter !== 'all' && item.plan !== planFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q)
      );
    });
  }, [tenants, search, planFilter, statusFilter]);

  const metrics = useMemo(() => {
    const active = tenants.filter((t) => t.status === 'active');
    const mrr = active.reduce((sum, t) => sum + t.monthlyFee, 0);
    const totalEmployees = tenants.reduce((sum, t) => sum + t.employeesCount, 0);
    const totalAppointments = tenants.reduce((sum, t) => sum + t.appointmentsMonth, 0);
    const failedInvoices = invoices.filter((i) => i.status === 'failed').length;
    return {
      mrr,
      activeCount: active.length,
      trialCount: tenants.filter((t) => t.status === 'trial').length,
      totalEmployees,
      totalAppointments,
      failedInvoices,
    };
  }, [tenants, invoices]);

  const toggleStatus = async (tenant: TenantRecord) => {
    const nextStatus: TenantStatus = tenant.status === 'suspended' ? 'active' : 'suspended';
    setTenants((prev) =>
      prev.map((t) =>
        t.id === tenant.id
          ? {
              ...t,
              status: nextStatus,
              monthlyFee: nextStatus === 'active' ? planPriceMap[t.plan] : 0,
            }
          : t
      )
    );
    await fetch('/api/tenants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: tenant.id, status: nextStatus }),
    }).catch(() => {});
    appendAudit(
      nextStatus === 'suspended' ? 'Cuenta suspendida manualmente' : 'Cuenta reactivada',
      tenant.name,
      nextStatus === 'suspended' ? 'danger' : 'info'
    );
    setNotice(
      isEs
        ? `${tenant.name}: estado cambiado a ${nextStatus === 'active' ? 'Activa' : 'Suspendida'}.`
        : `${tenant.name}: status updated to ${nextStatus}.`
    );
  };

  const changePlan = async (tenant: TenantRecord, plan: PlanTier) => {
    setTenants((prev) =>
      prev.map((t) =>
        t.id === tenant.id
          ? {
              ...t,
              plan,
              monthlyFee: t.status === 'active' ? planPriceMap[plan] : t.monthlyFee,
            }
          : t
      )
    );
    await fetch('/api/tenants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: tenant.id, plan }),
    }).catch(() => {});
    appendAudit(`Cambio de plan a ${plan.toUpperCase()}`, tenant.name, 'info');
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newOwner.trim()) return;
    let created: TenantRecord | null = null;
    try {
      const res = await fetch('/api/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          owner: newOwner.trim(),
          email: newEmail.trim() || undefined,
          city: newCity.trim() || undefined,
          plan: newPlan,
        }),
      });
      if (res.ok) {
        created = (await res.json()) as TenantRecord;
      }
    } catch {
      // Fallback below
    }
    if (!created) {
      created = {
        id: `tenant-${Date.now()}`,
        name: newName.trim(),
        owner: newOwner.trim(),
        email: newEmail.trim() || 'admin@nueva-barberia.example',
        city: newCity.trim() || 'CDMX',
        plan: newPlan,
        status: 'active',
        branchesCount: 1,
        employeesCount: 3,
        monthlyFee: planPriceMap[newPlan],
        appointmentsMonth: 0,
        createdAt: new Date().toISOString().slice(0, 10),
        enabledModules: { ...DEFAULT_ENABLED_MODULES },
      };
    }
    setTenants((prev) => [created!, ...prev]);
    appendAudit(`Alta manual de tenant (${newPlan.toUpperCase()})`, created.name, 'info');
    setNewName('');
    setNewOwner('');
    setNewEmail('');
    setNewCity('');
    setIsCreateModalOpen(false);
    setNotice(isEs ? `Barbería "${created.name}" creada.` : `Barbershop "${created.name}" created.`);
  };

  const selectedScopeTenant = useMemo(
    () => (selectedModuleScope === 'global' ? null : tenants.find((t) => t.id === selectedModuleScope) ?? null),
    [selectedModuleScope, tenants]
  );

  const activeScopeModules: Record<SaaSModuleId, boolean> = useMemo(() => {
    if (!selectedScopeTenant) return enabledModules;
    return {
      ...DEFAULT_ENABLED_MODULES,
      ...(selectedScopeTenant.enabledModules ?? {}),
    };
  }, [selectedScopeTenant, enabledModules]);

  const updateScopeModule = async (modId: SaaSModuleId, nextVal: boolean) => {
    if (!selectedScopeTenant) {
      toggleModule(modId, nextVal);
      return;
    }
    const nextModules: Record<SaaSModuleId, boolean> = {
      ...DEFAULT_ENABLED_MODULES,
      ...(selectedScopeTenant.enabledModules ?? {}),
      [modId]: nextVal,
    };
    setTenants((prev) =>
      prev.map((t) => (t.id === selectedScopeTenant.id ? { ...t, enabledModules: nextModules } : t))
    );
    await fetch('/api/tenants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: selectedScopeTenant.id, enabledModules: { [modId]: nextVal } }),
    }).catch(() => {});
  };

  const setScopeAllModules = async (nextModules: Record<SaaSModuleId, boolean>) => {
    if (!selectedScopeTenant) {
      setAllModules(nextModules);
      return;
    }
    setTenants((prev) =>
      prev.map((t) => (t.id === selectedScopeTenant.id ? { ...t, enabledModules: nextModules } : t))
    );
    await fetch('/api/tenants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: selectedScopeTenant.id, enabledModules: nextModules }),
    }).catch(() => {});
  };

  const markInvoicePaid = (inv: InvoiceRecord) => {
    setInvoices((prev) => prev.map((i) => (i.id === inv.id ? { ...i, status: 'paid' } : i)));
    appendAudit(`Cobro confirmado (${inv.id})`, inv.tenantName, 'info');
    setNotice(isEs ? `Factura ${inv.id} marcada como pagada.` : `Invoice ${inv.id} marked as paid.`);
  };

  const tenantColumns: DataTableColumn<TenantRecord>[] = [
    {
      key: 'name',
      header: isEs ? 'Barbería (Tenant)' : 'Barbershop (Tenant)',
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-[#111827]">{row.name}</span>
          <span className="text-xs text-[#475569]">
            {row.owner} · {row.city}
          </span>
        </div>
      ),
    },
    {
      key: 'plan',
      header: isEs ? 'Plan SaaS' : 'SaaS Plan',
      render: (row) => (
        <select
          aria-label={isEs ? `Plan de ${row.name}` : `${row.name} plan`}
          value={row.plan}
          onChange={(e) => changePlan(row, e.target.value as PlanTier)}
          className="h-8 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#507DE9] cursor-pointer"
        >
          {plans.map((p) => (
            <option key={p.tier} value={p.tier}>
              {p.name} (${p.priceMxn})
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'usage',
      header: isEs ? 'Uso / MRR' : 'Usage / MRR',
      className: 'tabular-nums',
      render: (row) => {
        const planCfg = plans.find((p) => p.tier === row.plan);
        return (
          <div className="flex flex-col">
            <span className="font-medium text-[#111827]">{formatCurrency(row.monthlyFee)}</span>
            <span className="text-xs text-[#475569]">
              {row.branchesCount}/{planCfg?.maxBranches ?? '-'} suc. · {row.employeesCount}/{planCfg?.maxStaff ?? '-'} emp.
            </span>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: isEs ? 'Estado' : 'Status',
      render: (row) => {
        const variant =
          row.status === 'active' ? 'success' : row.status === 'trial' ? 'warning' : 'danger';
        const label =
          row.status === 'active'
            ? isEs
              ? 'Activa'
              : 'Active'
            : row.status === 'trial'
            ? isEs
              ? 'Prueba'
              : 'Trial'
            : isEs
            ? 'Suspendida'
            : 'Suspended';
        return (
          <Badge variant={variant} dot>
            {label}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: isEs ? 'Acciones' : 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSelectedModuleScope(row.id);
              setActiveTab('modules');
            }}
          >
            {isEs ? 'Módulos' : 'Modules'}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelectedTenant(row)}>
            {isEs ? 'Detalle' : 'Details'}
          </Button>
          <Button
            size="sm"
            variant={row.status === 'suspended' ? 'primary' : 'secondary'}
            onClick={() => toggleStatus(row)}
          >
            {row.status === 'suspended'
              ? isEs
                ? 'Reactivar'
                : 'Reactivate'
              : isEs
              ? 'Suspender'
              : 'Suspend'}
          </Button>
        </div>
      ),
    },
  ];

  const invoiceColumns: DataTableColumn<InvoiceRecord>[] = [
    { key: 'id', header: 'ID', className: 'tabular-nums font-medium text-[#111827]', render: (r) => r.id },
    { key: 'tenant', header: isEs ? 'Barbería' : 'Tenant', render: (r) => r.tenantName },
    { key: 'plan', header: 'Plan', render: (r) => r.plan.toUpperCase() },
    { key: 'method', header: isEs ? 'Pasarela' : 'Gateway', className: 'text-[#475569]', render: (r) => r.method },
    { key: 'date', header: isEs ? 'Fecha' : 'Date', className: 'tabular-nums text-[#475569]', render: (r) => r.date },
    {
      key: 'amount',
      header: isEs ? 'Monto' : 'Amount',
      align: 'right',
      className: 'tabular-nums font-semibold',
      render: (r) => formatCurrency(r.amount),
    },
    {
      key: 'status',
      header: isEs ? 'Estado' : 'Status',
      render: (r) => (
        <Badge
          variant={r.status === 'paid' ? 'success' : r.status === 'pending' ? 'warning' : 'danger'}
          dot
        >
          {r.status === 'paid'
            ? isEs
              ? 'Pagada'
              : 'Paid'
            : r.status === 'pending'
            ? isEs
              ? 'Pendiente'
              : 'Pending'
            : isEs
            ? 'Fallida'
            : 'Failed'}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: isEs ? 'Acción' : 'Action',
      align: 'right',
      render: (r) =>
        r.status !== 'paid' ? (
          <Button size="sm" variant="primary" leftIcon={<RefreshCw className="w-3 h-3" />} onClick={() => markInvoicePaid(r)}>
            {isEs ? 'Confirmar cobro' : 'Mark paid'}
          </Button>
        ) : (
          <span className="text-xs text-[#475569]">—</span>
        ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      {/* Dedicated Superadmin Top Shell */}
      <header className="h-[72px] bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[10px] bg-[#507DE9] text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold tracking-tight">Barber Shop</span>
              <Badge variant="primary">SUPERADMIN SAAS</Badge>
            </div>
            <p className="text-[11px] text-[#475569]">
              {isEs
                ? 'Consola global de plataforma · Multi-tenant'
                : 'Global platform console · Multi-tenant'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            role="group"
            aria-label={isEs ? 'Selector de idioma' : 'Language selector'}
            className="inline-flex items-center rounded-[10px] bg-[#FFFFFF] border border-[#E2E8F0] p-0.5"
          >
            {(['es', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                className={[
                  'px-2.5 py-1.5 rounded-[8px] text-xs font-semibold uppercase transition-colors cursor-pointer',
                  locale === code
                    ? 'bg-[#507DE9] text-white'
                    : 'text-[#475569] hover:text-[#111827]',
                ].join(' ')}
              >
                {code}
              </button>
            ))}
          </div>

          <Link href="/">
            <Button variant="secondary" size="sm" rightIcon={<ExternalLink className="w-3.5 h-3.5" />}>
              {isEs ? 'Ver App Cliente' : 'View Client App'}
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-[26px] font-bold tracking-[-0.5px]">
              {isEs ? 'Centro de Control SaaS' : 'SaaS Control Center'}
            </h1>
            <p className="text-sm text-[#475569]">
              {isEs
                ? 'Administra barberías registradas, facturación, planes comerciales y auditoría global.'
                : 'Manage registered barbershops, billing, commercial plans, and global audit logs.'}
            </p>
          </div>
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setIsCreateModalOpen(true)}>
            {isEs ? 'Nueva barbería' : 'New barbershop'}
          </Button>
        </div>

        {notice && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] bg-[#ECFDF5] border border-[#16A34A]/40 text-sm text-[#111827]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs text-[#475569] hover:text-[#111827] cursor-pointer"
            >
              {isEs ? 'Cerrar' : 'Close'}
            </button>
          </div>
        )}

        {/* SaaS Platform KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          <KpiCard
            title={isEs ? 'MRR Plataforma' : 'Platform MRR'}
            value={formatCurrency(metrics.mrr)}
            delta="+14.2%"
            deltaTone="positive"
            subtitle={isEs ? 'Ingresos recurrentes' : 'Recurring revenue'}
            icon={<CreditCard className="w-5 h-5" />}
          />
          <KpiCard
            title={isEs ? 'Barberías activas' : 'Active tenants'}
            value={metrics.activeCount}
            delta={`${metrics.trialCount} ${isEs ? 'en prueba' : 'in trial'}`}
            deltaTone="neutral"
            subtitle={isEs ? `${tenants.length} registradas` : `${tenants.length} registered`}
            icon={<Building2 className="w-5 h-5" />}
          />
          <KpiCard
            title={isEs ? 'Usuarios / Barberos' : 'Total staff seats'}
            value={metrics.totalEmployees}
            delta="+18"
            deltaTone="positive"
            subtitle={isEs ? 'En toda la plataforma' : 'Across all tenants'}
            icon={<Users className="w-5 h-5" />}
          />
          <KpiCard
            title={isEs ? 'Citas procesadas / mes' : 'Monthly appointments'}
            value={metrics.totalAppointments.toLocaleString('en-US')}
            delta={metrics.failedInvoices > 0 ? `${metrics.failedInvoices} cobro fallido` : '99.98% uptime'}
            deltaTone={metrics.failedInvoices > 0 ? 'negative' : 'positive'}
            subtitle={isEs ? 'Operación global' : 'Global volume'}
            icon={<Activity className="w-5 h-5" />}
          />
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label={isEs ? 'Secciones Superadmin' : 'Superadmin sections'}
          className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3"
        >
          {(
            [
              { id: 'tenants', icon: Building2, es: 'Barberías (Tenants)', en: 'Barbershops (Tenants)' },
              { id: 'modules', icon: SlidersHorizontal, es: 'Módulos del SaaS', en: 'SaaS Modules' },
              { id: 'billing', icon: Receipt, es: 'Facturación y Cobros', en: 'Billing & Invoices' },
              { id: 'plans', icon: Layers, es: 'Planes y Límites', en: 'Plans & Limits' },
              { id: 'audit', icon: FileText, es: 'Auditoría y Sistema', en: 'Audit & System' },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'inline-flex items-center gap-2 px-4 py-2 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer',
                  active
                    ? 'bg-[#507DE9] text-white'
                    : 'bg-[#FFFFFF] text-[#475569] border border-[#E2E8F0] hover:text-[#111827]',
                ].join(' ')}
              >
                <Icon className="w-4 h-4" />
                {isEs ? tab.es : tab.en}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Tenants */}
        {activeTab === 'tenants' && (
          <Card padding="lg" className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="w-full md:max-w-sm">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    isEs ? 'Buscar barbería, dueño o ciudad...' : 'Search barbershop, owner or city...'
                  }
                  leftIcon={<Search className="w-4 h-4" />}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Select
                  aria-label={isEs ? 'Filtrar por plan' : 'Filter by plan'}
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value as 'all' | PlanTier)}
                  options={[
                    { value: 'all', label: isEs ? 'Todos los planes' : 'All plans' },
                    { value: 'basic', label: 'Básico' },
                    { value: 'pro', label: 'Pro' },
                    { value: 'premium', label: 'Premium' },
                  ]}
                  className="w-40"
                />
                <Select
                  aria-label={isEs ? 'Filtrar por estado' : 'Filter by status'}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | TenantStatus)}
                  options={[
                    { value: 'all', label: isEs ? 'Todos los estados' : 'All statuses' },
                    { value: 'active', label: isEs ? 'Activa' : 'Active' },
                    { value: 'trial', label: isEs ? 'Prueba' : 'Trial' },
                    { value: 'suspended', label: isEs ? 'Suspendida' : 'Suspended' },
                  ]}
                  className="w-40"
                />
              </div>
            </div>

            <DataTable
              columns={tenantColumns}
              data={filteredTenants}
              keyExtractor={(row) => row.id}
              emptyMessage={
                isEs ? 'No se encontraron barberías con esos filtros.' : 'No barbershops match these filters.'
              }
            />
          </Card>
        )}

        {/* Tab 2: Billing & Invoices */}
        {activeTab === 'billing' && (
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-title text-base font-semibold">
                  {isEs ? 'Historial de Cobros y Suscripciones' : 'Subscription Billing History'}
                </h2>
                <p className="text-xs text-[#475569]">
                  {isEs
                    ? 'Pagos recurrentes vía Mercado Pago, Stripe y transferencias SPEI'
                    : 'Recurring payments via Mercado Pago, Stripe, and SPEI'}
                </p>
              </div>
            </div>
            <DataTable
              columns={invoiceColumns}
              data={invoices}
              keyExtractor={(row) => row.id}
            />
          </Card>
        )}

        {/* Tab 3: Plans & Limits Editor */}
        {activeTab === 'plans' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const count = tenants.filter((t) => t.plan === plan.tier).length;
              return (
                <Card key={plan.tier} padding="lg" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-lg font-bold">{plan.name}</h2>
                    <Badge variant="neutral" className="tabular-nums">
                      {count} {isEs ? 'cuentas' : 'tenants'}
                    </Badge>
                  </div>

                  <div className="space-y-3">
                    <Input
                      type="number"
                      label={isEs ? 'Precio mensual (MXN)' : 'Monthly price (MXN)'}
                      value={String(plan.priceMxn)}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setPlans((prev) =>
                          prev.map((p) => (p.tier === plan.tier ? { ...p, priceMxn: val } : p))
                        );
                      }}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        type="number"
                        label={isEs ? 'Máx. sucursales' : 'Max branches'}
                        value={String(plan.maxBranches)}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 1;
                          setPlans((prev) =>
                            prev.map((p) => (p.tier === plan.tier ? { ...p, maxBranches: val } : p))
                          );
                        }}
                      />
                      <Input
                        type="number"
                        label={isEs ? 'Máx. empleados' : 'Max staff'}
                        value={String(plan.maxStaff)}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 1;
                          setPlans((prev) =>
                            prev.map((p) => (p.tier === plan.tier ? { ...p, maxStaff: val } : p))
                          );
                        }}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                    <span className="text-[#475569]">
                      {isEs ? 'Kiosco & Checador GPS' : 'GPS Check-in & Kiosk'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPlans((prev) =>
                          prev.map((p) => (p.tier === plan.tier ? { ...p, gpsKiosk: !p.gpsKiosk } : p))
                        )
                      }
                      className={[
                        'px-2.5 py-1 rounded-[6px] font-semibold cursor-pointer',
                        plan.gpsKiosk ? 'bg-[#ECFDF5] text-[#16A34A]' : 'bg-[#F1F5F9] text-[#475569]',
                      ].join(' ')}
                    >
                      {plan.gpsKiosk ? (isEs ? 'Incluido' : 'Included') : isEs ? 'No incluido' : 'Disabled'}
                    </button>
                  </div>

                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      appendAudit(`Actualización comercial plan ${plan.name}`, `Precio $${plan.priceMxn} MXN`, 'info');
                      setNotice(
                        isEs
                          ? `Plan ${plan.name} actualizado ($${plan.priceMxn} MXN/mes).`
                          : `Plan ${plan.name} updated.`
                      );
                    }}
                  >
                    {isEs ? 'Guardar cambios del plan' : 'Save plan changes'}
                  </Button>
                </Card>
              );
            })}
          </div>
        )}

        {/* Tab 4: Audit & Global Platform Config */}
        {activeTab === 'audit' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card padding="lg" className="lg:col-span-8 space-y-4">
              <h2 className="font-title text-base font-semibold">
                {isEs ? 'Registro de Auditoría Global' : 'Global Audit Log'}
              </h2>
              <div className="divide-y divide-[#E2E8F0]">
                {auditLogs.map((log) => (
                  <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-[#111827]">{log.action}</p>
                      <p className="text-xs text-[#475569]">
                        {log.target} · <span className="text-[#507DE9]">{log.actor}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={log.severity === 'danger' ? 'danger' : log.severity === 'warning' ? 'warning' : 'neutral'}>
                        {log.severity.toUpperCase()}
                      </Badge>
                      <span className="text-xs text-[#475569] tabular-nums">{log.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card padding="lg" className="lg:col-span-4 space-y-4 h-fit">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-[#507DE9]" />
                <h2 className="font-title text-base font-semibold">
                  {isEs ? 'Parámetros Globales SaaS' : 'Global SaaS Parameters'}
                </h2>
              </div>
              <Input
                type="number"
                label={isEs ? 'Días de prueba gratis' : 'Default free trial (days)'}
                value={trialDays}
                onChange={(e) => setTrialDays(e.target.value)}
              />
              <Input
                type="number"
                label={isEs ? 'Días de gracia antes de suspender' : 'Grace period before suspend (days)'}
                value={autoSuspendDays}
                onChange={(e) => setAutoSuspendDays(e.target.value)}
              />
              <div className="flex items-center justify-between p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-xs font-medium">
                  {isEs ? 'Modo mantenimiento global' : 'Global maintenance mode'}
                </span>
                <button
                  type="button"
                  onClick={() => setMaintenanceMode((v) => !v)}
                  className={[
                    'px-2.5 py-1 rounded-[6px] text-xs font-semibold cursor-pointer',
                    maintenanceMode ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#ECFDF5] text-[#16A34A]',
                  ].join(' ')}
                >
                  {maintenanceMode ? 'ON' : 'OFF'}
                </button>
              </div>
              <Button
                className="w-full"
                onClick={() => {
                  appendAudit('Actualización de parámetros globales SaaS', `Prueba ${trialDays}d · Gracia ${autoSuspendDays}d`, 'warning');
                  setNotice(isEs ? 'Parámetros globales guardados.' : 'Global parameters saved.');
                }}
              >
                {isEs ? 'Guardar parámetros' : 'Save parameters'}
              </Button>
            </Card>
          </div>
        )}

        {/* Tab 5: SaaS Modules Feature Flags */}
        {activeTab === 'modules' && (
          <div className="space-y-4">
            <Card padding="md" className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-title text-base font-semibold">
                  {selectedScopeTenant
                    ? `${isEs ? 'Módulos de' : 'Modules for'} ${selectedScopeTenant.name}`
                    : isEs
                    ? 'Control Global de Módulos del SaaS'
                    : 'Global SaaS Modules Control'}
                </h2>
                <p className="text-xs text-[#475569]">
                  {selectedScopeTenant
                    ? isEs
                      ? `Personaliza qué módulos tiene activos esta barbería, independiente de su plan (${selectedScopeTenant.plan.toUpperCase()}).`
                      : `Customize active modules for this barbershop, independent of its plan (${selectedScopeTenant.plan.toUpperCase()}).`
                    : isEs
                    ? 'Control global de plataforma o selecciona una barbería específica para configurar sus módulos independientes del plan.'
                    : 'Global platform control or select a specific barbershop to configure modules independently of its plan.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  aria-label={isEs ? 'Seleccionar cliente o alcance global' : 'Select client or global scope'}
                  value={selectedModuleScope}
                  onChange={(e) => setSelectedModuleScope(e.target.value)}
                  options={[
                    {
                      value: 'global',
                      label: isEs ? '🌐 Plataforma Global (todos)' : '🌐 Global Platform (all)',
                    },
                    ...tenants.map((t) => ({
                      value: t.id,
                      label: `💈 ${t.name} (${t.plan.toUpperCase()})`,
                    })),
                  ]}
                  className="w-64"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    void setScopeAllModules({ ...DEFAULT_ENABLED_MODULES });
                    const targetLabel = selectedScopeTenant ? selectedScopeTenant.name : 'Plataforma SaaS';
                    appendAudit('Todos los módulos habilitados', targetLabel, 'info');
                    setNotice(
                      isEs
                        ? `Todos los módulos habilitados para ${targetLabel}.`
                        : `All modules enabled for ${targetLabel}.`
                    );
                  }}
                >
                  {isEs ? 'Habilitar todos' : 'Enable all'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const essentialOnly: Record<SaaSModuleId, boolean> = {
                      dashboard: true,
                      agenda: true,
                      clientes: true,
                      servicios: true,
                      pos: true,
                      caja: true,
                      inventario: false,
                      personal: true,
                      kiosco: false,
                      reportes: false,
                      configuracion: true,
                      barbero: true,
                      booking: true,
                    };
                    void setScopeAllModules(essentialOnly);
                    const targetLabel = selectedScopeTenant ? selectedScopeTenant.name : 'Plataforma SaaS';
                    appendAudit('Perfil de módulos esenciales activado', targetLabel, 'warning');
                    setNotice(
                      isEs
                        ? `Solo módulos esenciales activos para ${targetLabel}.`
                        : `Essential modules only for ${targetLabel}.`
                    );
                  }}
                >
                  {isEs ? 'Solo esenciales' : 'Essentials only'}
                </Button>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {SAAS_MODULES.map((mod) => {
                const isEnabled = activeScopeModules[mod.id] !== false;
                return (
                  <Card key={mod.id} padding="md" className="flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-title text-sm font-semibold text-[#111827]">
                            {isEs ? mod.nameEs : mod.nameEn}
                          </h3>
                          <Badge variant={isEnabled ? 'success' : 'neutral'} dot>
                            {isEnabled
                              ? isEs
                                ? 'Activo'
                                : 'Enabled'
                              : isEs
                              ? 'Desactivado'
                              : 'Disabled'}
                          </Badge>
                        </div>
                        <p className="text-[11px] font-mono text-[#507DE9] mt-0.5">{mod.href}</p>
                        <p className="text-xs text-[#475569] mt-1.5">
                          {isEs ? mod.descEs : mod.descEn}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]">
                      <span className="text-[11px] uppercase tracking-wider text-[#475569] font-semibold">
                        {mod.category}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isEnabled}
                        onClick={() => {
                          const nextVal = !isEnabled;
                          void updateScopeModule(mod.id, nextVal);
                          const targetLabel = selectedScopeTenant ? selectedScopeTenant.name : mod.href;
                          appendAudit(
                            `${nextVal ? 'Módulo habilitado' : 'Módulo deshabilitado'}: ${mod.nameEs}`,
                            targetLabel,
                            nextVal ? 'info' : 'warning'
                          );
                          setNotice(
                            `${selectedScopeTenant ? `${selectedScopeTenant.name} · ` : ''}${isEs ? mod.nameEs : mod.nameEn}: ${
                              nextVal
                                ? isEs
                                  ? 'Habilitado'
                                  : 'Enabled'
                                : isEs
                                ? 'Deshabilitado'
                                : 'Disabled'
                            }`
                          );
                        }}
                        className={[
                          'px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer',
                          isEnabled
                            ? 'bg-[#ECFDF5] text-[#16A34A] border border-[#16A34A]/40 hover:bg-[#FEF2F2] hover:text-[#DC2626] hover:border-[#DC2626]/40'
                            : 'bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0] hover:bg-[#507DE9] hover:text-white',
                        ].join(' ')}
                      >
                        {isEnabled
                          ? isEs
                            ? 'Deshabilitar'
                            : 'Disable'
                          : isEs
                          ? 'Habilitar'
                          : 'Enable'}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Tenant Detail Modal */}
      <Modal
        open={Boolean(selectedTenant)}
        onClose={() => setSelectedTenant(null)}
        title={selectedTenant?.name ?? ''}
        size="md"
      >
        {selectedTenant && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0]">
              <div>
                <p className="text-xs text-[#475569]">{isEs ? 'Propietario' : 'Owner'}</p>
                <p className="font-medium">{selectedTenant.owner}</p>
              </div>
              <div>
                <p className="text-xs text-[#475569]">{isEs ? 'Correo' : 'Email'}</p>
                <p className="font-medium">{selectedTenant.email}</p>
              </div>
              <div>
                <p className="text-xs text-[#475569]">{isEs ? 'Ciudad' : 'City'}</p>
                <p className="font-medium">{selectedTenant.city}</p>
              </div>
              <div>
                <p className="text-xs text-[#475569]">{isEs ? 'Fecha de alta' : 'Created at'}</p>
                <p className="font-medium tabular-nums">{selectedTenant.createdAt}</p>
              </div>
            </div>
            <div className="flex justify-between items-center pt-2 gap-2">
              <div className="flex items-center gap-2">
                <Link href="/">
                  <Button variant="secondary" size="sm" rightIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                    {isEs ? 'Abrir panel del cliente' : 'Open tenant panel'}
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedModuleScope(selectedTenant.id);
                    setSelectedTenant(null);
                    setActiveTab('modules');
                  }}
                >
                  {isEs ? 'Configurar módulos' : 'Configure modules'}
                </Button>
              </div>
              <Button size="sm" onClick={() => setSelectedTenant(null)}>
                {isEs ? 'Cerrar' : 'Close'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Tenant Modal */}
      <Modal
        open={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title={isEs ? 'Registrar nueva barbería (Tenant)' : 'Register new barbershop (Tenant)'}
        size="md"
      >
        <form onSubmit={handleCreateTenant} className="space-y-4">
          <Input
            label={isEs ? 'Nombre del negocio' : 'Business name'}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ej. Barbería Imperial"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={isEs ? 'Propietario' : 'Owner'}
              value={newOwner}
              onChange={(e) => setNewOwner(e.target.value)}
              placeholder="Ej. Luis Navarro"
              required
            />
            <Input
              label={isEs ? 'Ciudad / Zona' : 'City / District'}
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              placeholder="Ej. CDMX · Condesa"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="email"
              label={isEs ? 'Correo de acceso' : 'Admin email'}
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="admin@barberia.example"
            />
            <Select
              label={isEs ? 'Plan inicial' : 'Initial plan'}
              value={newPlan}
              onChange={(e) => setNewPlan(e.target.value as PlanTier)}
              options={plans.map((p) => ({
                value: p.tier,
                label: `${p.name} — $${p.priceMxn} MXN`,
              }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setIsCreateModalOpen(false)}>
              {isEs ? 'Cancelar' : 'Cancel'}
            </Button>
            <Button type="submit" leftIcon={<CheckCircle2 className="w-4 h-4" />}>
              {isEs ? 'Crear cuenta' : 'Create tenant'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
