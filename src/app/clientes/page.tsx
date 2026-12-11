'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Crown,
  DollarSign,
  Mail,
  Phone,
  Scissors,
  Search,
  ShoppingBag,
  UserPlus,
  Users,
} from 'lucide-react';
import { useLocale } from '@/i18n/LocaleContext';
import { useBarberOS } from '@/context/BarberOSContext';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Input,
  KpiCard,
  Modal,
  Select,
} from '@/components/ui';
import type { BadgeVariant, DataTableColumn } from '@/components/ui';
import type { Customer, CustomerTier } from '@/types/barberos';

type TierFilter = 'all' | CustomerTier;

const TIER_BADGE: Record<CustomerTier, BadgeVariant> = {
  vip: 'primary',
  regular: 'neutral',
  new: 'success',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function ClientesPage() {
  const { locale, t, formatCurrency } = useLocale();
  const {
    activeBranchId,
    activeBranch,
    customers,
    barbers,
    appointments,
    addCustomer,
    updateCustomer,
  } = useBarberOS();

  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [branchOnly, setBranchOnly] = useState<boolean>(true);

  // Add Customer Modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formTier, setFormTier] = useState<CustomerTier>('new');
  const [formBarberId, setFormBarberId] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Customer Detail Modal
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState('');

  const scopedCustomers = useMemo(
    () => (branchOnly ? customers.filter((c) => c.branchId === activeBranchId) : customers),
    [customers, branchOnly, activeBranchId]
  );

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedCustomers.filter((c) => {
      if (tierFilter !== 'all' && c.tier !== tierFilter) return false;
      if (q) {
        const hay = `${c.name} ${c.phone} ${c.email ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedCustomers, tierFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = scopedCustomers.length;
    const vip = scopedCustomers.filter((c) => c.tier === 'vip').length;
    const totalVisits = scopedCustomers.reduce((sum, c) => sum + c.visits, 0);
    const avgSpend =
      total > 0
        ? Math.round(scopedCustomers.reduce((sum, c) => sum + c.totalSpent, 0) / total)
        : 0;
    return { total, vip, totalVisits, avgSpend };
  }, [scopedCustomers]);

  const tierLabel = (tier: CustomerTier): string => {
    if (tier === 'vip') return 'VIP';
    if (tier === 'regular') return 'Regular';
    return locale === 'es' ? 'Nuevo' : 'New';
  };

  const getBarberName = (barberId?: string): string => {
    if (!barberId) return locale === 'es' ? 'Sin preferencia' : 'No preference';
    return barbers.find((b) => b.id === barberId)?.name ?? '—';
  };

  const openAddModal = () => {
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormTier('new');
    setFormBarberId(barbers.find((b) => b.branchId === activeBranchId)?.id ?? barbers[0]?.id ?? '');
    setFormNotes('');
    setIsAddOpen(true);
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) return;
    addCustomer({
      name: formName.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim() || undefined,
      tier: formTier,
      preferredBarberId: formBarberId || undefined,
      branchId: activeBranchId,
      notes: formNotes.trim() || undefined,
    });
    setIsAddOpen(false);
  };

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? null,
    [customers, selectedCustomerId]
  );

  const selectedCustomerAppointments = useMemo(
    () =>
      selectedCustomer
        ? appointments.filter((a) => a.customerId === selectedCustomer.id)
        : [],
    [appointments, selectedCustomer]
  );

  const openDetailModal = (customer: Customer) => {
    setSelectedCustomerId(customer.id);
    setEditNotes(customer.notes ?? '');
  };

  const handleSaveNotes = () => {
    if (!selectedCustomer) return;
    updateCustomer(selectedCustomer.id, { notes: editNotes.trim() || undefined });
    setSelectedCustomerId(null);
  };

  const columns: DataTableColumn<Customer>[] = [
    {
      key: 'name',
      header: t('col_customer'),
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#3D2719] border border-[#C47B4A]/40 flex items-center justify-center text-xs font-semibold text-[#C47B4A] shrink-0">
            {getInitials(row.name)}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-[#F4EFE8] truncate">{row.name}</p>
            <p className="text-xs text-[#A7A19A] truncate">{row.email ?? '—'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: locale === 'es' ? 'Teléfono' : 'Phone',
      className: 'tabular-nums text-[#A7A19A]',
      render: (row) => row.phone,
    },
    {
      key: 'tier',
      header: locale === 'es' ? 'Nivel' : 'Tier',
      render: (row) => <Badge variant={TIER_BADGE[row.tier]}>{tierLabel(row.tier)}</Badge>,
    },
    {
      key: 'barber',
      header: locale === 'es' ? 'Barbero preferido' : 'Preferred barber',
      className: 'text-[#A7A19A]',
      render: (row) => getBarberName(row.preferredBarberId),
    },
    {
      key: 'visits',
      header: locale === 'es' ? 'Visitas' : 'Visits',
      align: 'right',
      className: 'tabular-nums',
      render: (row) => row.visits,
    },
    {
      key: 'totalSpent',
      header: locale === 'es' ? 'Gasto total' : 'Total spent',
      align: 'right',
      className: 'tabular-nums font-medium',
      render: (row) => formatCurrency(row.totalSpent),
    },
    {
      key: 'lastVisit',
      header: locale === 'es' ? 'Última visita' : 'Last visit',
      className: 'tabular-nums text-[#A7A19A]',
      render: (row) => row.lastVisit,
    },
    {
      key: 'actions',
      header: locale === 'es' ? 'Acciones' : 'Actions',
      align: 'right',
      render: (row) => (
        <div
          className="inline-flex items-center gap-1.5 justify-end"
          onClick={(e) => e.stopPropagation()}
        >
          <Button size="sm" variant="secondary" onClick={() => openDetailModal(row)}>
            {locale === 'es' ? 'Perfil' : 'Profile'}
          </Button>
          <Link href="/pos">
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<ShoppingBag className="w-3.5 h-3.5 text-[#C47B4A]" />}
            >
              POS
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[26px] leading-[32px] font-bold tracking-[-0.5px] text-[#F4EFE8]">
            {t('nav_customers')}
          </h1>
          <p className="text-sm text-[#A7A19A] mt-1">
            {branchOnly ? activeBranch.name : locale === 'es' ? 'Todas las sucursales' : 'All branches'}{' '}
            ·{' '}
            {locale === 'es'
              ? 'Directorio CRM, preferencias de corte e historial de consumo'
              : 'CRM directory, grooming preferences and spend history'}
          </p>
        </div>

        <Button
          variant="primary"
          onClick={openAddModal}
          leftIcon={<UserPlus className="w-4 h-4" />}
        >
          {t('action_add_customer')}
        </Button>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <KpiCard
          title={locale === 'es' ? 'Total clientes' : 'Total customers'}
          value={stats.total}
          icon={<Users className="w-5 h-5" />}
        />
        <KpiCard
          title={locale === 'es' ? 'Clientes VIP' : 'VIP customers'}
          value={stats.vip}
          icon={<Crown className="w-5 h-5" />}
        />
        <KpiCard
          title={locale === 'es' ? 'Visitas acumuladas' : 'Total visits'}
          value={stats.totalVisits}
          icon={<Scissors className="w-5 h-5" />}
        />
        <KpiCard
          title={locale === 'es' ? 'Gasto promedio' : 'Average spend'}
          value={formatCurrency(stats.avgSpend)}
          icon={<DollarSign className="w-5 h-5" />}
        />
      </section>

      {/* Search & Filters */}
      <Card padding="md" className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="w-full md:max-w-md">
            <Input
              aria-label={locale === 'es' ? 'Buscar clientes' : 'Search customers'}
              placeholder={
                locale === 'es'
                  ? 'Buscar por nombre, teléfono o correo...'
                  : 'Search by name, phone or email...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>

          <div
            role="group"
            aria-label={locale === 'es' ? 'Filtro de sucursal' : 'Branch scope'}
            className="inline-flex items-center p-1 rounded-[10px] bg-[#171717] border border-[#383838] self-start md:self-auto"
          >
            <button
              type="button"
              onClick={() => setBranchOnly(true)}
              className={[
                'px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors cursor-pointer',
                branchOnly
                  ? 'bg-[#303030] text-[#F4EFE8]'
                  : 'text-[#A7A19A] hover:text-[#F4EFE8]',
              ].join(' ')}
            >
              {activeBranch.name}
            </button>
            <button
              type="button"
              onClick={() => setBranchOnly(false)}
              className={[
                'px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors cursor-pointer',
                !branchOnly
                  ? 'bg-[#303030] text-[#F4EFE8]'
                  : 'text-[#A7A19A] hover:text-[#F4EFE8]',
              ].join(' ')}
            >
              {locale === 'es' ? 'Todas' : 'All'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { key: 'all', es: 'Todos', en: 'All' },
              { key: 'vip', es: 'VIP', en: 'VIP' },
              { key: 'regular', es: 'Regular', en: 'Regular' },
              { key: 'new', es: 'Nuevos', en: 'New' },
            ] as const
          ).map((pill) => {
            const active = tierFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setTierFilter(pill.key)}
                className={[
                  'px-3 py-1.5 rounded-[8px] text-xs font-medium border transition-colors cursor-pointer',
                  active
                    ? 'bg-[#3D2719] text-[#C47B4A] border-[#C47B4A]/50'
                    : 'bg-[#171717] text-[#A7A19A] border-[#383838] hover:text-[#F4EFE8]',
                ].join(' ')}
              >
                {locale === 'es' ? pill.es : pill.en}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Customers Table */}
      <DataTable
        columns={columns}
        data={filteredCustomers}
        keyExtractor={(row) => row.id}
        onRowClick={openDetailModal}
        emptyMessage={
          locale === 'es'
            ? 'No se encontraron clientes con los filtros actuales.'
            : 'No customers found matching the current filters.'
        }
      />

      {/* Add Customer Modal */}
      <Modal
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title={t('action_add_customer')}
        description={activeBranch.name}
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsAddOpen(false)}>
              {t('action_cancel')}
            </Button>
            <Button type="submit" form="add-customer-form" variant="primary">
              {t('action_save')}
            </Button>
          </>
        }
      >
        <form id="add-customer-form" onSubmit={handleAddCustomer} className="flex flex-col gap-4">
          <Input
            label={locale === 'es' ? 'Nombre completo' : 'Full name'}
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            placeholder="Ej. Sebastián Vargas"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={locale === 'es' ? 'Teléfono' : 'Phone'}
              value={formPhone}
              onChange={(e) => setFormPhone(e.target.value)}
              placeholder="+52 55 0000 0000"
              required
            />
            <Input
              label={locale === 'es' ? 'Correo (opcional)' : 'Email (optional)'}
              type="email"
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              placeholder="cliente@correo.com"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label={locale === 'es' ? 'Nivel' : 'Tier'}
              value={formTier}
              onChange={(e) => setFormTier(e.target.value as CustomerTier)}
              options={[
                { value: 'new', label: locale === 'es' ? 'Nuevo' : 'New' },
                { value: 'regular', label: 'Regular' },
                { value: 'vip', label: 'VIP' },
              ]}
            />
            <Select
              label={locale === 'es' ? 'Barbero preferido' : 'Preferred barber'}
              value={formBarberId}
              onChange={(e) => setFormBarberId(e.target.value)}
              options={[
                { value: '', label: locale === 'es' ? 'Sin preferencia' : 'No preference' },
                ...barbers.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </div>
          <Input
            label={locale === 'es' ? 'Notas de estilo / preferencias' : 'Style notes / preferences'}
            value={formNotes}
            onChange={(e) => setFormNotes(e.target.value)}
            placeholder={
              locale === 'es'
                ? 'Ej. Taper fade #1, navaja suave...'
                : 'E.g. Taper fade #1, light razor...'
            }
          />
        </form>
      </Modal>

      {/* Customer Detail Modal */}
      <Modal
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomerId(null)}
        title={selectedCustomer?.name ?? ''}
        description={
          selectedCustomer
            ? `${tierLabel(selectedCustomer.tier)} · ${selectedCustomer.visits} ${
                locale === 'es' ? 'visitas' : 'visits'
              }`
            : undefined
        }
        size="lg"
        footer={
          <>
            <Link href="/agenda">
              <Button variant="secondary" leftIcon={<Calendar className="w-4 h-4 text-[#C47B4A]" />}>
                {t('action_new_appointment')}
              </Button>
            </Link>
            <Button variant="primary" onClick={handleSaveNotes}>
              {t('action_save')}
            </Button>
          </>
        }
      >
        {selectedCustomer && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-[10px] bg-[#171717] border border-[#2B2B2B]">
                <p className="text-xs text-[#A7A19A]">
                  {locale === 'es' ? 'Contacto' : 'Contact'}
                </p>
                <p className="text-sm text-[#F4EFE8] mt-1 flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#C47B4A]" aria-hidden="true" />
                  {selectedCustomer.phone}
                </p>
                {selectedCustomer.email && (
                  <p className="text-xs text-[#A7A19A] mt-1 flex items-center gap-1.5 truncate">
                    <Mail className="w-3.5 h-3.5 text-[#C47B4A]" aria-hidden="true" />
                    {selectedCustomer.email}
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-[10px] bg-[#171717] border border-[#2B2B2B]">
                <p className="text-xs text-[#A7A19A]">
                  {locale === 'es' ? 'Consumo total' : 'Total spend'}
                </p>
                <p className="font-headline text-lg font-bold text-[#F4EFE8] mt-1 tabular-nums">
                  {formatCurrency(selectedCustomer.totalSpent)}
                </p>
                <p className="text-xs text-[#A7A19A] mt-0.5 tabular-nums">
                  {locale === 'es' ? 'Última visita:' : 'Last visit:'} {selectedCustomer.lastVisit}
                </p>
              </div>

              <div className="p-3.5 rounded-[10px] bg-[#171717] border border-[#2B2B2B]">
                <p className="text-xs text-[#A7A19A]">
                  {locale === 'es' ? 'Barbero preferido' : 'Preferred barber'}
                </p>
                <p className="text-sm font-medium text-[#F4EFE8] mt-1">
                  {getBarberName(selectedCustomer.preferredBarberId)}
                </p>
                <div className="mt-2">
                  <Select
                    aria-label={locale === 'es' ? 'Cambiar nivel' : 'Change tier'}
                    value={selectedCustomer.tier}
                    onChange={(e) =>
                      updateCustomer(selectedCustomer.id, {
                        tier: e.target.value as CustomerTier,
                      })
                    }
                    options={[
                      { value: 'new', label: locale === 'es' ? 'Nuevo' : 'New' },
                      { value: 'regular', label: 'Regular' },
                      { value: 'vip', label: 'VIP' },
                    ]}
                  />
                </div>
              </div>
            </div>

            <Input
              label={locale === 'es' ? 'Notas de estilo' : 'Style notes'}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder={
                locale === 'es'
                  ? 'Agregar preferencias del cliente...'
                  : 'Add customer preferences...'
              }
            />

            <div>
              <h3 className="text-xs font-semibold text-[#A7A19A] uppercase tracking-wider mb-2">
                {locale === 'es' ? 'Citas registradas' : 'Recorded appointments'}
              </h3>
              {selectedCustomerAppointments.length === 0 ? (
                <p className="text-xs text-[#A7A19A] py-3">
                  {locale === 'es' ? 'Sin citas recientes.' : 'No recent appointments.'}
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {selectedCustomerAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="p-3 rounded-[10px] bg-[#171717] border border-[#2B2B2B] flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#F4EFE8]">{apt.serviceName}</p>
                        <p className="text-[#A7A19A] tabular-nums">
                          {apt.date} · {apt.time} · {apt.barberName}
                        </p>
                      </div>
                      <span className="font-semibold text-[#C47B4A] tabular-nums">
                        {formatCurrency(apt.price)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
