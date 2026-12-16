'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Plus,
  QrCode,
  Scissors,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DataTable,
  Input,
  KpiCard,
  Modal,
  QrBookingModal,
  Select,
  type BadgeVariant,
  type DataTableColumn,
} from '@/components/ui';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import type { AttendanceRecord, Barber, BarberStatus, BranchId } from '@/types/barberos';

type TabKey = 'commissions' | 'attendance' | 'schedules';

interface StaffCommissionRow {
  barber: Barber;
  branchName: string;
  servicesCount: number;
  grossRevenue: number;
  commissionRate: number;
  commissionAmount: number;
  attendanceToday?: AttendanceRecord;
  settled: boolean;
}

const STATUS_BADGE: Record<BarberStatus, BadgeVariant> = {
  available: 'success',
  busy: 'primary',
  break: 'warning',
  off: 'neutral',
};

const WEEKLY_SHIFTS: Record<string, { days: string; daysEn: string; hours: string; rest: string; restEn: string }> = {
  'barber-mateo': {
    days: 'Lun - Sáb',
    daysEn: 'Mon - Sat',
    hours: '09:00 - 18:00',
    rest: 'Domingo',
    restEn: 'Sunday',
  },
  'barber-carlos': {
    days: 'Mar - Dom',
    daysEn: 'Tue - Sun',
    hours: '11:00 - 20:00',
    rest: 'Lunes',
    restEn: 'Monday',
  },
  'barber-diego': {
    days: 'Mié - Dom',
    daysEn: 'Wed - Sun',
    hours: '10:00 - 19:00',
    rest: 'Lun - Mar',
    restEn: 'Mon - Tue',
  },
};

export default function PersonalPage() {
  const { locale, t, formatCurrency } = useLocale();
  const {
    branches,
    barbers,
    commissions,
    attendance,
    sales,
    appointments,
    toggleBarberAttendance,
    updateBarberStatus,
    addBarber,
    deleteBarber,
  } = useBarberOS();

  const [activeTab, setActiveTab] = useState<TabKey>('commissions');
  const [branchFilter, setBranchFilter] = useState<'all' | BranchId>('all');
  const [settledIds, setSettledIds] = useState<Record<string, boolean>>({});
  const [selectedBarberId, setSelectedBarberId] = useState<string | null>(null);
  const [settleBanner, setSettleBanner] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [qrBarber, setQrBarber] = useState<Barber | null>(null);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Barbero Senior');
  const [newBranchId, setNewBranchId] = useState<BranchId>('recreo');
  const [newSpecialty, setNewSpecialty] = useState('Corte caballero y barba');
  const [newPhone, setNewPhone] = useState('+52 55 ');
  const [newCommissionPct, setNewCommissionPct] = useState('40');

  const isEs = locale === 'es';

  const branchNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const b of branches) {
      map[b.id] = b.name;
    }
    return map;
  }, [branches]);

  const rows = useMemo<StaffCommissionRow[]>(() => {
    return barbers
      .filter((b) => branchFilter === 'all' || b.branchId === branchFilter)
      .map((barber) => {
        const comm = commissions.find((c) => c.barberId === barber.id);
        const att = attendance.find((a) => a.barberId === barber.id);
        return {
          barber,
          branchName: branchNameMap[barber.branchId] ?? barber.branchId,
          servicesCount: comm?.servicesCount ?? barber.completedToday,
          grossRevenue: comm?.grossRevenue ?? barber.revenueToday,
          commissionRate: comm?.commissionRate ?? barber.commissionRate,
          commissionAmount: comm?.commissionAmount ?? Math.round(barber.revenueToday * barber.commissionRate),
          attendanceToday: att,
          settled: Boolean(settledIds[barber.id]),
        };
      });
  }, [barbers, branchFilter, commissions, attendance, branchNameMap, settledIds]);

  const filteredAttendance = useMemo(() => {
    return attendance.filter((a) => branchFilter === 'all' || a.branchId === branchFilter);
  }, [attendance, branchFilter]);

  const filteredBarbers = useMemo(() => {
    return barbers.filter((b) => branchFilter === 'all' || b.branchId === branchFilter);
  }, [barbers, branchFilter]);

  const totals = useMemo(() => {
    const activeCount = filteredBarbers.filter((b) => b.status !== 'off').length;
    const totalServices = rows.reduce((acc, r) => acc + r.servicesCount, 0);
    const totalRevenue = rows.reduce((acc, r) => acc + r.grossRevenue, 0);
    const pendingCommissions = rows
      .filter((r) => !r.settled)
      .reduce((acc, r) => acc + r.commissionAmount, 0);
    const totalCommissions = rows.reduce((acc, r) => acc + r.commissionAmount, 0);
    return { activeCount, totalServices, totalRevenue, pendingCommissions, totalCommissions };
  }, [filteredBarbers, rows]);

  const selectedRow = useMemo(
    () => rows.find((r) => r.barber.id === selectedBarberId) ?? null,
    [rows, selectedBarberId]
  );

  const selectedBarberSales = useMemo(() => {
    if (!selectedRow) return [];
    return sales.filter((s) => s.barberId === selectedRow.barber.id);
  }, [sales, selectedRow]);

  const selectedBarberAppointments = useMemo(() => {
    if (!selectedRow) return [];
    return appointments.filter((a) => a.barberId === selectedRow.barber.id);
  }, [appointments, selectedRow]);

  const handleSettleAll = () => {
    const pending = rows.filter((r) => !r.settled);
    if (pending.length === 0) return;
    const next: Record<string, boolean> = { ...settledIds };
    for (const r of pending) {
      next[r.barber.id] = true;
    }
    setSettledIds(next);
    setSettleBanner(
      isEs
        ? `Comisiones liquidadas para ${pending.length} barbero(s) por ${formatCurrency(totals.pendingCommissions)}.`
        : `Commissions settled for ${pending.length} barber(s) totaling ${formatCurrency(totals.pendingCommissions)}.`
    );
  };

  const handleSettleOne = (barberId: string, name: string, amount: number) => {
    setSettledIds((prev) => ({ ...prev, [barberId]: true }));
    setSettleBanner(
      isEs
        ? `Comisión de ${name} (${formatCurrency(amount)}) marcada como liquidada.`
        : `Commission for ${name} (${formatCurrency(amount)}) marked as settled.`
    );
  };

  const getBarberStatusLabel = (status: BarberStatus) => {
    const map: Record<BarberStatus, string> = {
      available: t('status_available'),
      busy: t('status_busy'),
      break: t('status_break'),
      off: t('status_off'),
    };
    return map[status];
  };

  const commissionColumns: DataTableColumn<StaffCommissionRow>[] = [
    {
      key: 'barber',
      header: isEs ? 'Barbero' : 'Barber',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#EEF2FF] border border-[#507DE9]/40 flex items-center justify-center text-xs font-semibold text-[#507DE9] shrink-0">
            {row.barber.avatarInitials}
          </div>
          <div>
            <p className="font-medium text-[#111827]">{row.barber.name}</p>
            <p className="text-xs text-[#475569]">
              {isEs ? row.barber.role : row.barber.roleEn} · {row.branchName}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'attendance',
      header: isEs ? 'Asistencia' : 'Attendance',
      render: (row) => {
        if (!row.attendanceToday) {
          return <Badge variant="neutral">{isEs ? 'Sin registro' : 'No record'}</Badge>;
        }
        return (
          <div className="flex items-center gap-2">
            <Badge variant={row.attendanceToday.checkOut ? 'neutral' : 'success'} dot>
              {row.attendanceToday.checkOut
                ? isEs
                  ? 'Salió'
                  : 'Checked out'
                : isEs
                ? 'En turno'
                : 'On shift'}
            </Badge>
            <span className="text-xs text-[#475569] tabular-nums">
              {row.attendanceToday.checkIn}
              {row.attendanceToday.checkOut ? ` – ${row.attendanceToday.checkOut}` : ''}
            </span>
          </div>
        );
      },
    },
    {
      key: 'services',
      header: isEs ? 'Servicios' : 'Services',
      align: 'right',
      render: (row) => <span className="tabular-nums font-medium">{row.servicesCount}</span>,
    },
    {
      key: 'sales',
      header: isEs ? 'Venta bruta' : 'Gross sales',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums text-[#111827]">{formatCurrency(row.grossRevenue)}</span>
      ),
    },
    {
      key: 'rule',
      header: isEs ? 'Regla %' : 'Rule %',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums text-[#475569]">
          {Math.round(row.commissionRate * 100)}%
        </span>
      ),
    },
    {
      key: 'commission',
      header: isEs ? 'Comisión acumulada' : 'Accumulated',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums font-semibold text-[#507DE9]">
          {formatCurrency(row.commissionAmount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: isEs ? 'Estado' : 'Status',
      render: (row) => (
        <Badge variant={row.settled ? 'success' : 'warning'} dot>
          {row.settled
            ? isEs
              ? 'Liquidado'
              : 'Settled'
            : isEs
            ? 'Pendiente'
            : 'Pending'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: isEs ? 'Acciones' : 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<QrCode className="w-3.5 h-3.5" />}
            onClick={() => setQrBarber(row.barber)}
          >
            QR
          </Button>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Eye className="w-3.5 h-3.5" />}
            onClick={() => setSelectedBarberId(row.barber.id)}
          >
            {isEs ? 'Ver desglose' : 'Breakdown'}
          </Button>
          {!row.settled && (
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                handleSettleOne(row.barber.id, row.barber.name, row.commissionAmount)
              }
            >
              {isEs ? 'Liquidar' : 'Settle'}
            </Button>
          )}
          <Button
            size="sm"
            variant="danger"
            aria-label={isEs ? `Eliminar a ${row.barber.name}` : `Delete ${row.barber.name}`}
            onClick={() => {
              deleteBarber(row.barber.id);
              setSettleBanner(
                isEs ? `${row.barber.name} eliminado del equipo.` : `${row.barber.name} removed from team.`
              );
            }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  const attendanceColumns: DataTableColumn<AttendanceRecord>[] = [
    {
      key: 'barber',
      header: isEs ? 'Barbero' : 'Barber',
      render: (rec) => <span className="font-medium text-[#111827]">{rec.barberName}</span>,
    },
    {
      key: 'branch',
      header: isEs ? 'Sucursal' : 'Branch',
      render: (rec) => (
        <span className="text-[#475569]">{branchNameMap[rec.branchId] ?? rec.branchId}</span>
      ),
    },
    {
      key: 'date',
      header: isEs ? 'Fecha' : 'Date',
      render: (rec) => <span className="tabular-nums text-[#475569]">{rec.date}</span>,
    },
    {
      key: 'checkIn',
      header: isEs ? 'Entrada' : 'Check-in',
      render: (rec) => <span className="tabular-nums text-[#16A34A] font-medium">{rec.checkIn}</span>,
    },
    {
      key: 'checkOut',
      header: isEs ? 'Salida' : 'Check-out',
      render: (rec) => (
        <span className="tabular-nums text-[#475569]">{rec.checkOut ?? '—'}</span>
      ),
    },
    {
      key: 'status',
      header: isEs ? 'Estado' : 'Status',
      render: (rec) => {
        const badgeVariant: BadgeVariant =
          rec.status === 'present' ? 'success' : rec.status === 'late' ? 'warning' : 'danger';
        const label =
          rec.status === 'present'
            ? isEs
              ? 'Presente'
              : 'Present'
            : rec.status === 'late'
            ? isEs
              ? 'Retardo'
              : 'Late'
            : isEs
            ? 'Ausente'
            : 'Absent';
        return (
          <Badge variant={badgeVariant} dot>
            {label}
          </Badge>
        );
      },
    },
    {
      key: 'action',
      header: isEs ? 'Control' : 'Control',
      align: 'right',
      render: (rec) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => toggleBarberAttendance(rec.barberId)}
        >
          {rec.checkOut
            ? isEs
              ? 'Reabrir turno'
              : 'Reopen shift'
            : isEs
            ? 'Registrar salida'
            : 'Clock out'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-[#111827] tracking-[-0.4px]">
            {isEs ? 'Personal, Asistencia y Comisiones' : 'Staff, Attendance & Commissions'}
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            {isEs
              ? 'Control de turnos, productividad por barbero y liquidación de comisiones'
              : 'Shift control, barber productivity, and commission settlements'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-48">
            <Select
              aria-label={isEs ? 'Filtrar sucursal' : 'Filter branch'}
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value as 'all' | BranchId)}
              options={[
                { value: 'all', label: isEs ? 'Todas las sucursales' : 'All branches' },
                ...branches.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </div>
          <Button
            variant="secondary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            {isEs ? 'Agregar personal' : 'Add staff'}
          </Button>
          <Button
            variant="primary"
            leftIcon={<Wallet className="w-4 h-4" />}
            disabled={totals.pendingCommissions === 0}
            onClick={handleSettleAll}
          >
            {isEs ? 'Liquidar comisiones' : 'Settle commissions'}
          </Button>
        </div>
      </div>

      {settleBanner && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] bg-[#ECFDF5] border border-[#16A34A]/40 text-sm text-[#111827]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>{settleBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSettleBanner(null)}
            className="text-xs text-[#475569] hover:text-[#111827] cursor-pointer"
          >
            {t('action_close')}
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title={isEs ? 'Personal activo' : 'Active staff'}
          value={`${totals.activeCount} / ${filteredBarbers.length}`}
          delta={isEs ? 'En turno hoy' : 'On shift today'}
          deltaTone="positive"
          icon={<Users className="w-5 h-5" />}
        />
        <KpiCard
          title={isEs ? 'Servicios realizados' : 'Services completed'}
          value={totals.totalServices}
          delta={isEs ? 'Jornada actual' : 'Current shift'}
          deltaTone="neutral"
          icon={<Scissors className="w-5 h-5" />}
        />
        <KpiCard
          title={isEs ? 'Venta bruta equipo' : 'Team gross sales'}
          value={formatCurrency(totals.totalRevenue)}
          delta={isEs ? 'Servicios + POS' : 'Services + POS'}
          deltaTone="positive"
          icon={<DollarSign className="w-5 h-5" />}
        />
        <KpiCard
          title={isEs ? 'Comisiones por liquidar' : 'Pending commissions'}
          value={formatCurrency(totals.pendingCommissions)}
          delta={`${isEs ? 'Total' : 'Total'}: ${formatCurrency(totals.totalCommissions)}`}
          deltaTone={totals.pendingCommissions > 0 ? 'neutral' : 'positive'}
          icon={<Wallet className="w-5 h-5" />}
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3 overflow-x-auto">
        {(
          [
            { key: 'commissions', labelEs: 'Comisiones', labelEn: 'Commissions' },
            { key: 'attendance', labelEs: 'Asistencia', labelEn: 'Attendance' },
            { key: 'schedules', labelEs: 'Horarios', labelEn: 'Schedules' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={[
                'px-4 py-2 rounded-[10px] text-sm font-medium transition-colors duration-120 cursor-pointer whitespace-nowrap',
                active
                  ? 'bg-[#EEF2FF] text-[#507DE9] border border-[#507DE9]/40'
                  : 'text-[#475569] hover:text-[#111827] hover:bg-[#FFFFFF]',
              ].join(' ')}
            >
              {isEs ? tab.labelEs : tab.labelEn}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'commissions' && (
        <DataTable
          columns={commissionColumns}
          data={rows}
          keyExtractor={(r) => r.barber.id}
          emptyMessage={t('table_empty')}
        />
      )}

      {activeTab === 'attendance' && (
        <DataTable
          columns={attendanceColumns}
          data={filteredAttendance}
          keyExtractor={(r) => r.id}
          emptyMessage={t('table_empty')}
        />
      )}

      {activeTab === 'schedules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBarbers.map((barber) => {
            const shift = WEEKLY_SHIFTS[barber.id] ?? {
              days: 'Lun - Sáb',
              daysEn: 'Mon - Sat',
              hours: '09:00 - 18:00',
              rest: 'Domingo',
              restEn: 'Sunday',
            };
            return (
              <Card key={barber.id}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#EEF2FF] border border-[#507DE9]/40 flex items-center justify-center text-sm font-semibold text-[#507DE9]">
                      {barber.avatarInitials}
                    </div>
                    <div>
                      <CardTitle>{barber.name}</CardTitle>
                      <CardDescription>
                        {isEs ? barber.role : barber.roleEn} ·{' '}
                        {branchNameMap[barber.branchId]}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={STATUS_BADGE[barber.status]} dot>
                    {getBarberStatusLabel(barber.status)}
                  </Badge>
                </CardHeader>

                <CardContent className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                    <div>
                      <p className="text-[#475569]">{isEs ? 'Días laborales' : 'Work days'}</p>
                      <p className="font-medium text-[#111827] mt-0.5">
                        {isEs ? shift.days : shift.daysEn}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#475569]">{isEs ? 'Descanso' : 'Day off'}</p>
                      <p className="font-medium text-[#111827] mt-0.5">
                        {isEs ? shift.rest : shift.restEn}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center gap-2 pt-1 border-t border-[#E2E8F0]">
                      <Clock className="w-3.5 h-3.5 text-[#507DE9]" />
                      <span className="text-[#475569]">{isEs ? 'Horario:' : 'Shift:'}</span>
                      <span className="tabular-nums font-medium text-[#111827]">
                        {shift.hours}
                      </span>
                    </div>
                  </div>

                  <Select
                    label={isEs ? 'Estado actual' : 'Current status'}
                    value={barber.status}
                    onChange={(e) =>
                      updateBarberStatus(barber.id, e.target.value as BarberStatus)
                    }
                    options={[
                      { value: 'available', label: t('status_available') },
                      { value: 'busy', label: t('status_busy') },
                      { value: 'break', label: t('status_break') },
                      { value: 'off', label: t('status_off') },
                    ]}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Breakdown Modal */}
      <Modal
        open={Boolean(selectedRow)}
        onClose={() => setSelectedBarberId(null)}
        title={
          selectedRow
            ? `${isEs ? 'Desglose de comisiones' : 'Commission breakdown'} — ${selectedRow.barber.name}`
            : ''
        }
        description={
          selectedRow
            ? `${isEs ? selectedRow.barber.role : selectedRow.barber.roleEn} · ${selectedRow.branchName}`
            : undefined
        }
        size="lg"
        footer={
          selectedRow && (
            <>
              <Button variant="secondary" onClick={() => setSelectedBarberId(null)}>
                {t('action_close')}
              </Button>
              {!selectedRow.settled && (
                <Button
                  variant="primary"
                  onClick={() => {
                    handleSettleOne(
                      selectedRow.barber.id,
                      selectedRow.barber.name,
                      selectedRow.commissionAmount
                    );
                    setSelectedBarberId(null);
                  }}
                >
                  {isEs ? 'Liquidar comisión' : 'Settle commission'}
                </Button>
              )}
            </>
          )
        }
      >
        {selectedRow && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#475569]">{isEs ? 'Servicios' : 'Services'}</p>
                <p className="text-lg font-bold text-[#111827] tabular-nums mt-0.5">
                  {selectedRow.servicesCount}
                </p>
              </div>
              <div className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#475569]">{isEs ? 'Venta bruta' : 'Gross sales'}</p>
                <p className="text-lg font-bold text-[#111827] tabular-nums mt-0.5">
                  {formatCurrency(selectedRow.grossRevenue)}
                </p>
              </div>
              <div className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#475569]">{isEs ? 'Tasa' : 'Rate'}</p>
                <p className="text-lg font-bold text-[#111827] tabular-nums mt-0.5">
                  {Math.round(selectedRow.commissionRate * 100)}%
                </p>
              </div>
              <div className="p-3 rounded-[10px] bg-[#EEF2FF]/50 border border-[#507DE9]/40">
                <p className="text-xs text-[#507DE9]">{isEs ? 'A pagar' : 'Payout'}</p>
                <p className="text-lg font-bold text-[#111827] tabular-nums mt-0.5">
                  {formatCurrency(selectedRow.commissionAmount)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#475569] mb-2">
                {isEs ? 'Ventas registradas hoy' : 'Sales recorded today'}
              </h4>
              {selectedBarberSales.length === 0 ? (
                <p className="text-xs text-[#475569] py-3 px-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0]">
                  {isEs
                    ? 'Los servicios base provienen del resumen de turno.'
                    : 'Base services are aggregated from shift summary.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedBarberSales.map((sale) => (
                    <div
                      key={sale.id}
                      className="flex items-center justify-between p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#111827]">{sale.customerName}</p>
                        <p className="text-xs text-[#475569]">
                          {sale.items.map((i) => i.name).join(', ')}
                        </p>
                      </div>
                      <span className="tabular-nums font-semibold text-[#111827]">
                        {formatCurrency(sale.total)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#475569] mb-2">
                {isEs ? 'Citas asignadas hoy' : 'Assigned appointments today'}
              </h4>
              {selectedBarberAppointments.length === 0 ? (
                <p className="text-xs text-[#475569]">
                  {isEs ? 'Sin citas asignadas.' : 'No assigned appointments.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedBarberAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="flex items-center justify-between p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="tabular-nums text-xs font-medium text-[#507DE9]">
                          {apt.time}
                        </span>
                        <div>
                          <p className="text-[#111827] font-medium">{apt.serviceName}</p>
                          <p className="text-xs text-[#475569]">{apt.customerName}</p>
                        </div>
                      </div>
                      <span className="tabular-nums text-[#111827]">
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

      <Modal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={isEs ? 'Agregar personal / barbero' : 'Add staff / barber'}
        size="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newName.trim()) return;
            const initials = newName
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase() ?? '')
              .join('');
            const rate = Math.min(100, Math.max(0, Number(newCommissionPct) || 40)) / 100;
            const created = addBarber({
              name: newName.trim(),
              role: newRole.trim() || 'Barbero',
              roleEn: newRole.trim() || 'Barber',
              branchId: newBranchId,
              status: 'available',
              commissionRate: rate,
              specialty: newSpecialty.trim() || 'Corte y barba',
              specialtyEn: newSpecialty.trim() || 'Haircut & beard',
              phone: newPhone.trim() || '+52 55 0000 0000',
              avatarInitials: initials || 'BS',
            });
            setNewName('');
            setIsAddModalOpen(false);
            setSettleBanner(
              isEs
                ? `${created.name} agregado al equipo correctamente.`
                : `${created.name} added to team.`
            );
          }}
          className="space-y-4"
        >
          <Input
            label={isEs ? 'Nombre completo *' : 'Full name *'}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ej. Roberto Sánchez"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={isEs ? 'Rol / Puesto' : 'Role'}
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="Ej. Barbero Senior"
            />
            <Select
              label={isEs ? 'Sucursal asignada' : 'Assigned branch'}
              value={newBranchId}
              onChange={(e) => setNewBranchId(e.target.value)}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={isEs ? 'Teléfono' : 'Phone'}
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />
            <Input
              type="number"
              min={0}
              max={100}
              label={isEs ? 'Comisión (%)' : 'Commission (%)'}
              value={newCommissionPct}
              onChange={(e) => setNewCommissionPct(e.target.value)}
            />
          </div>
          <Input
            label={isEs ? 'Especialidad' : 'Specialty'}
            value={newSpecialty}
            onChange={(e) => setNewSpecialty(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setIsAddModalOpen(false)}>
              {isEs ? 'Cancelar' : 'Cancel'}
            </Button>
            <Button type="submit" leftIcon={<Plus className="w-4 h-4" />}>
              {isEs ? 'Guardar personal' : 'Save staff'}
            </Button>
          </div>
        </form>
      </Modal>

      <QrBookingModal
        open={Boolean(qrBarber)}
        onClose={() => setQrBarber(null)}
        title={qrBarber ? `${isEs ? 'QR de Citas ·' : 'Booking QR ·'} ${qrBarber.name}` : ''}
        subtitle={
          qrBarber
            ? isEs
              ? `Al escanear este QR, el cliente agendará directo con ${qrBarber.name} en ${branchNameMap[qrBarber.branchId] ?? qrBarber.branchId}.`
              : `Scanning this QR preselects ${qrBarber.name} at ${branchNameMap[qrBarber.branchId] ?? qrBarber.branchId}.`
            : undefined
        }
        bookingPath={qrBarber ? `/booking/${qrBarber.branchId}?barber=${qrBarber.id}` : '/booking/recreo'}
        fileName={qrBarber ? `qr-${qrBarber.id}.png` : 'barber-qr.png'}
      />
    </div>
  );
}
