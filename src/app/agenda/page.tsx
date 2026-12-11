'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  LayoutGrid,
  List,
  Play,
  Plus,
  Scissors,
  Search,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { useLocale } from '@/i18n/LocaleContext';
import { useBarberOS } from '@/context/BarberOSContext';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  Input,
  KpiCard,
  Modal,
  Select,
} from '@/components/ui';
import type { BadgeVariant, DataTableColumn } from '@/components/ui';
import type { Appointment, AppointmentStatus } from '@/types/barberos';

type ViewMode = 'list' | 'barbers';
type StatusFilter = 'all' | AppointmentStatus;

const STATUS_BADGE: Record<AppointmentStatus, BadgeVariant> = {
  confirmed: 'success',
  in_progress: 'warning',
  completed: 'primary',
  cancelled: 'danger',
  pending: 'neutral',
};

export default function AgendaPage() {
  const { locale, t, formatCurrency } = useLocale();
  const {
    activeBranchId,
    activeBranch,
    appointments,
    barbers,
    customers,
    services,
    addAppointment,
    updateAppointmentStatus,
  } = useBarberOS();

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [barberFilter, setBarberFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('');

  // New Appointment Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formCustomerId, setFormCustomerId] = useState('');
  const [formBarberId, setFormBarberId] = useState('');
  const [formServiceId, setFormServiceId] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formTime, setFormTime] = useState('14:30');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormDate((prev) => prev || new Date().toISOString().slice(0, 10));
  }, []);

  const branchBarbers = useMemo(
    () => barbers.filter((b) => b.branchId === activeBranchId),
    [barbers, activeBranchId]
  );

  const branchAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.branchId === activeBranchId)
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [appointments, activeBranchId]
  );

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchAppointments.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (barberFilter !== 'all' && a.barberId !== barberFilter) return false;
      if (selectedDate && a.date !== selectedDate) return false;
      if (q) {
        const hay = `${a.customerName} ${a.barberName} ${a.serviceName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [branchAppointments, statusFilter, barberFilter, selectedDate, searchQuery]);

  const stats = useMemo(() => {
    const total = branchAppointments.length;
    const confirmed = branchAppointments.filter((a) => a.status === 'confirmed').length;
    const inProgress = branchAppointments.filter((a) => a.status === 'in_progress').length;
    const projectedRevenue = branchAppointments
      .filter((a) => a.status !== 'cancelled')
      .reduce((sum, a) => sum + a.price, 0);
    return { total, confirmed, inProgress, projectedRevenue };
  }, [branchAppointments]);

  const statusLabel = (status: AppointmentStatus): string => {
    switch (status) {
      case 'confirmed':
        return t('status_confirmed');
      case 'in_progress':
        return t('status_in_progress');
      case 'completed':
        return t('status_completed');
      case 'cancelled':
        return t('status_cancelled');
      case 'pending':
        return t('status_pending');
    }
  };

  const openNewModal = (presetBarberId?: string) => {
    setFormCustomerId(customers[0]?.id ?? '');
    setFormBarberId(presetBarberId ?? branchBarbers[0]?.id ?? barbers[0]?.id ?? '');
    setFormServiceId(services.find((s) => s.active)?.id ?? '');
    setFormDate(selectedDate || new Date().toISOString().slice(0, 10));
    setFormTime('14:30');
    setFormNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleAddAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    const customer = customers.find((c) => c.id === formCustomerId);
    const barber = barbers.find((b) => b.id === formBarberId);
    const service = services.find((s) => s.id === formServiceId);
    if (!customer || !barber || !service || !formDate.trim() || !formTime.trim()) {
      setFormError(
        locale === 'es'
          ? 'Completa cliente, barbero, servicio, fecha y hora.'
          : 'Please fill in customer, barber, service, date, and time.'
      );
      return;
    }
    setFormError(null);

    addAppointment({
      branchId: activeBranchId,
      date: formDate,
      time: formTime,
      customerId: customer.id,
      customerName: customer.name,
      barberId: barber.id,
      barberName: barber.name,
      serviceId: service.id,
      serviceName: locale === 'es' ? service.name : service.nameEn,
      durationMin: service.durationMin,
      price: service.price,
      status: 'confirmed',
      notes: formNotes.trim() || undefined,
    });
    setIsModalOpen(false);
  };

  const renderStatusActions = (apt: Appointment) => (
    <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
      {apt.status === 'pending' && (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
          leftIcon={<Check className="w-3.5 h-3.5 text-[#4E9B78]" />}
        >
          {locale === 'es' ? 'Confirmar' : 'Confirm'}
        </Button>
      )}
      {(apt.status === 'pending' || apt.status === 'confirmed') && (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => updateAppointmentStatus(apt.id, 'in_progress')}
          leftIcon={<Play className="w-3.5 h-3.5 text-[#C47B4A]" />}
        >
          {locale === 'es' ? 'Iniciar' : 'Start'}
        </Button>
      )}
      {apt.status === 'in_progress' && (
        <Button
          size="sm"
          variant="primary"
          onClick={() => updateAppointmentStatus(apt.id, 'completed')}
          leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
        >
          {locale === 'es' ? 'Completar' : 'Complete'}
        </Button>
      )}
      {apt.status === 'completed' && (
        <Link href="/pos">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<ShoppingBag className="w-3.5 h-3.5 text-[#C47B4A]" />}
          >
            {locale === 'es' ? 'Cobrar en POS' : 'Checkout'}
          </Button>
        </Link>
      )}
      {apt.status !== 'completed' && apt.status !== 'cancelled' && (
        <Button
          size="sm"
          variant="ghost"
          aria-label={locale === 'es' ? 'Cancelar cita' : 'Cancel appointment'}
          onClick={() => updateAppointmentStatus(apt.id, 'cancelled')}
          leftIcon={<XCircle className="w-3.5 h-3.5 text-[#D65F5F]" />}
        >
          {locale === 'es' ? 'Cancelar' : 'Cancel'}
        </Button>
      )}
    </div>
  );

  const columns: DataTableColumn<Appointment>[] = [
    {
      key: 'time',
      header: t('col_time'),
      className: 'tabular-nums font-medium',
      render: (row) => (
        <div className="flex flex-col">
          <span className="inline-flex items-center gap-1.5 text-[#F4EFE8]">
            <Clock className="w-3.5 h-3.5 text-[#C47B4A]" aria-hidden="true" />
            {row.time}
          </span>
          <span className="text-[11px] text-[#A7A19A] tabular-nums">{row.date}</span>
        </div>
      ),
    },
    {
      key: 'customer',
      header: t('col_customer'),
      render: (row) => (
        <div>
          <p className="font-medium text-[#F4EFE8]">{row.customerName}</p>
          {row.notes && <p className="text-xs text-[#A7A19A] truncate max-w-[200px]">{row.notes}</p>}
        </div>
      ),
    },
    {
      key: 'barber',
      header: t('col_barber'),
      className: 'text-[#A7A19A]',
      render: (row) => row.barberName,
    },
    {
      key: 'service',
      header: t('col_service'),
      render: (row) => (
        <div>
          <p className="text-[#F4EFE8]">{row.serviceName}</p>
          <p className="text-xs text-[#A7A19A] tabular-nums">{row.durationMin} min</p>
        </div>
      ),
    },
    {
      key: 'price',
      header: t('col_total'),
      align: 'right',
      className: 'tabular-nums font-medium',
      render: (row) => formatCurrency(row.price),
    },
    {
      key: 'status',
      header: t('col_status'),
      render: (row) => (
        <Badge variant={STATUS_BADGE[row.status]} dot>
          {statusLabel(row.status)}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: locale === 'es' ? 'Acciones' : 'Actions',
      align: 'right',
      render: (row) => renderStatusActions(row),
    },
  ];

  const selectedService = services.find((s) => s.id === formServiceId);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-[26px] leading-[32px] font-bold tracking-[-0.5px] text-[#F4EFE8]">
            {locale === 'es' ? 'Agenda y Citas' : 'Schedule & Appointments'}
          </h1>
          <p className="text-sm text-[#A7A19A] mt-1">
            {activeBranch.name} ·{' '}
            {locale === 'es'
              ? 'Control de turnos, estados y asignación de barberos'
              : 'Shift control, appointment statuses and barber assignment'}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div
            role="group"
            aria-label={locale === 'es' ? 'Modo de vista' : 'View mode'}
            className="inline-flex items-center p-1 rounded-[10px] bg-[#252525] border border-[#383838]"
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={[
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'list'
                  ? 'bg-[#303030] text-[#F4EFE8]'
                  : 'text-[#A7A19A] hover:text-[#F4EFE8]',
              ].join(' ')}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              {locale === 'es' ? 'Lista' : 'List'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('barbers')}
              className={[
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'barbers'
                  ? 'bg-[#303030] text-[#F4EFE8]'
                  : 'text-[#A7A19A] hover:text-[#F4EFE8]',
              ].join(' ')}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              {locale === 'es' ? 'Por barbero' : 'By barber'}
            </button>
          </div>

          <Button
            variant="primary"
            onClick={() => openNewModal()}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            {t('action_new_appointment')}
          </Button>
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <KpiCard
          title={locale === 'es' ? 'Citas en sucursal' : 'Branch appointments'}
          value={stats.total}
          icon={<Calendar className="w-5 h-5" />}
        />
        <KpiCard
          title={t('status_confirmed')}
          value={stats.confirmed}
          icon={<Check className="w-5 h-5" />}
        />
        <KpiCard
          title={t('status_in_progress')}
          value={stats.inProgress}
          icon={<Scissors className="w-5 h-5" />}
        />
        <KpiCard
          title={locale === 'es' ? 'Ingresos proyectados' : 'Projected revenue'}
          value={formatCurrency(stats.projectedRevenue)}
          icon={<DollarSign className="w-5 h-5" />}
        />
      </section>

      {/* Filters Bar */}
      <Card padding="md" className="flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <Input
              label={locale === 'es' ? 'Buscar cita' : 'Search appointment'}
              placeholder={
                locale === 'es'
                  ? 'Cliente, barbero o servicio...'
                  : 'Customer, barber or service...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>
          <div className="md:col-span-4">
            <Select
              label={t('col_barber')}
              value={barberFilter}
              onChange={(e) => setBarberFilter(e.target.value)}
              options={[
                { value: 'all', label: locale === 'es' ? 'Todos los barberos' : 'All barbers' },
                ...branchBarbers.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </div>
          <div className="md:col-span-3 flex items-end gap-2">
            <Input
              label={locale === 'es' ? 'Fecha' : 'Date'}
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            {selectedDate && (
              <Button variant="ghost" size="md" onClick={() => setSelectedDate('')}>
                {locale === 'es' ? 'Todas' : 'All'}
              </Button>
            )}
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { key: 'all', es: 'Todas', en: 'All' },
              { key: 'pending', es: 'Pendiente', en: 'Pending' },
              { key: 'confirmed', es: 'Confirmada', en: 'Confirmed' },
              { key: 'in_progress', es: 'En curso', en: 'In progress' },
              { key: 'completed', es: 'Completada', en: 'Completed' },
              { key: 'cancelled', es: 'Cancelada', en: 'Cancelled' },
            ] as const
          ).map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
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

      {/* Main Content: List or Barber Columns */}
      {viewMode === 'list' ? (
        <DataTable
          columns={columns}
          data={filteredAppointments}
          keyExtractor={(row) => row.id}
          emptyMessage={
            locale === 'es'
              ? 'No hay citas que coincidan con los filtros.'
              : 'No appointments match the current filters.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {branchBarbers.map((barber) => {
            const barberApts = filteredAppointments.filter((a) => a.barberId === barber.id);
            return (
              <Card key={barber.id} className="flex flex-col gap-4">
                <CardHeader className="pb-3 border-b border-[#2B2B2B]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#3D2719] border border-[#C47B4A]/50 flex items-center justify-center text-xs font-semibold text-[#C47B4A] shrink-0">
                      {barber.avatarInitials}
                    </div>
                    <div>
                      <CardTitle>{barber.name}</CardTitle>
                      <p className="text-xs text-[#A7A19A]">
                        {locale === 'es' ? barber.role : barber.roleEn} ·{' '}
                        <span className="tabular-nums">{barberApts.length}</span>{' '}
                        {locale === 'es' ? 'citas' : 'appts'}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openNewModal(barber.id)}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    {locale === 'es' ? 'Cita' : 'Book'}
                  </Button>
                </CardHeader>

                <CardContent className="flex flex-col gap-3">
                  {barberApts.length === 0 ? (
                    <p className="text-xs text-[#A7A19A] text-center py-6">
                      {locale === 'es' ? 'Sin citas programadas' : 'No scheduled appointments'}
                    </p>
                  ) : (
                    barberApts.map((apt) => (
                      <div
                        key={apt.id}
                        className="p-3.5 rounded-[10px] bg-[#171717] border border-[#2B2B2B] flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C47B4A] tabular-nums">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            {apt.time} · {apt.durationMin} min
                          </span>
                          <Badge variant={STATUS_BADGE[apt.status]} dot>
                            {statusLabel(apt.status)}
                          </Badge>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[#F4EFE8]">{apt.customerName}</p>
                          <p className="text-xs text-[#A7A19A]">
                            {apt.serviceName} ·{' '}
                            <span className="text-[#F4EFE8] tabular-nums">
                              {formatCurrency(apt.price)}
                            </span>
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[#2B2B2B] flex justify-end">
                          {renderStatusActions(apt)}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* New Appointment Modal */}
      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={t('action_new_appointment')}
        description={activeBranch.name}
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
              {t('action_cancel')}
            </Button>
            <Button type="submit" form="agenda-new-apt-form" variant="primary">
              {t('action_save')}
            </Button>
          </>
        }
      >
        <form id="agenda-new-apt-form" onSubmit={handleAddAppointment} className="flex flex-col gap-4">
          {formError && (
            <p
              role="alert"
              className="text-xs text-[#D65F5F] bg-[#D65F5F]/10 border border-[#D65F5F]/30 rounded-[10px] px-3 py-2"
            >
              {formError}
            </p>
          )}
          <Select
            label={t('col_customer')}
            value={formCustomerId}
            onChange={(e) => setFormCustomerId(e.target.value)}
            options={customers.map((c) => ({
              value: c.id,
              label: `${c.name} (${c.phone})`,
            }))}
            required
          />
          <Select
            label={t('col_barber')}
            value={formBarberId}
            onChange={(e) => setFormBarberId(e.target.value)}
            options={barbers.map((b) => ({
              value: b.id,
              label: `${b.name} — ${locale === 'es' ? b.role : b.roleEn}`,
            }))}
            required
          />
          <Select
            label={t('col_service')}
            value={formServiceId}
            onChange={(e) => setFormServiceId(e.target.value)}
            options={services
              .filter((s) => s.active)
              .map((s) => ({
                value: s.id,
                label: `${locale === 'es' ? s.name : s.nameEn} — ${formatCurrency(s.price)} (${s.durationMin} min)`,
              }))}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={locale === 'es' ? 'Fecha' : 'Date'}
              type="date"
              value={formDate}
              onChange={(e) => setFormDate(e.target.value)}
              required
            />
            <Input
              label={t('col_time')}
              type="time"
              value={formTime}
              onChange={(e) => setFormTime(e.target.value)}
              required
            />
          </div>
          {selectedService && (
            <div className="p-3 rounded-[10px] bg-[#171717] border border-[#2B2B2B] flex items-center justify-between text-xs">
              <span className="text-[#A7A19A]">
                {locale === 'es' ? 'Duración estimada:' : 'Estimated duration:'}{' '}
                <strong className="text-[#F4EFE8] tabular-nums">
                  {selectedService.durationMin} min
                </strong>
              </span>
              <span className="text-[#C47B4A] font-semibold tabular-nums">
                {formatCurrency(selectedService.price)}
              </span>
            </div>
          )}
          <Input
            label={locale === 'es' ? 'Notas (opcional)' : 'Notes (optional)'}
            value={formNotes}
            onChange={(e) => setFormNotes(e.target.value)}
            placeholder={
              locale === 'es' ? 'Ej. Fade bajo, navaja tibia...' : 'E.g. Low fade, warm razor...'
            }
          />
        </form>
      </Modal>
    </div>
  );
}
