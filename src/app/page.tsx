'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Play,
  Plus,
  Scissors,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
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
import type { Appointment, AppointmentStatus, BarberStatus } from '@/types/barberos';

type DateRangeKey = 'today' | 'week' | 'month';
type ChartPeriodKey = '7D' | '30D' | '90D' | '1Y';

const APPOINTMENT_STATUS_BADGE: Record<AppointmentStatus, BadgeVariant> = {
  confirmed: 'success',
  in_progress: 'warning',
  completed: 'primary',
  cancelled: 'danger',
  pending: 'neutral',
};

const BARBER_STATUS_BADGE: Record<BarberStatus, BadgeVariant> = {
  available: 'success',
  busy: 'warning',
  break: 'neutral',
  off: 'danger',
};

const REVENUE_SERIES: Record<
  ChartPeriodKey,
  { labelsEs: string[]; labelsEn: string[]; values: number[] }
> = {
  '7D': {
    labelsEs: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    labelsEn: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    values: [8400, 9200, 8850, 10600, 12900, 14850, 11500],
  },
  '30D': {
    labelsEs: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'],
    labelsEn: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
    values: [48200, 53600, 61400, 68900],
  },
  '90D': {
    labelsEs: ['Mes 1', 'Mes 2', 'Mes 3'],
    labelsEn: ['Month 1', 'Month 2', 'Month 3'],
    values: [182000, 204500, 231800],
  },
  '1Y': {
    labelsEs: ['T1', 'T2', 'T3', 'T4'],
    labelsEn: ['Q1', 'Q2', 'Q3', 'Q4'],
    values: [540000, 612000, 648000, 715000],
  },
};

export default function DashboardPage() {
  const { locale, t, formatCurrency, formatDate } = useLocale();
  const {
    activeBranchId,
    activeBranch,
    appointments,
    barbers,
    customers,
    services,
    sales,
    products,
    cashRegister,
    addAppointment,
    updateAppointmentStatus,
  } = useBarberOS();

  const [dateRange, setDateRange] = useState<DateRangeKey>('today');
  const [chartPeriod, setChartPeriod] = useState<ChartPeriodKey>('7D');
  const [hoveredPoint, setHoveredPoint] = useState<{
    index: number;
    label: string;
    value: number;
  } | null>(null);

  // Quick New Appointment modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formCustomerId, setFormCustomerId] = useState('');
  const [formBarberId, setFormBarberId] = useState('');
  const [formServiceId, setFormServiceId] = useState('');
  const [formTime, setFormTime] = useState('15:00');
  const [formNotes, setFormNotes] = useState('');

  const branchAppointments = useMemo(
    () => appointments.filter((a) => a.branchId === activeBranchId),
    [appointments, activeBranchId]
  );

  const branchBarbers = useMemo(
    () => barbers.filter((b) => b.branchId === activeBranchId),
    [barbers, activeBranchId]
  );

  const branchCustomers = useMemo(
    () => customers.filter((c) => c.branchId === activeBranchId),
    [customers, activeBranchId]
  );

  const branchSales = useMemo(
    () => sales.filter((s) => s.branchId === activeBranchId),
    [sales, activeBranchId]
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.branchId === activeBranchId && p.stock <= p.minStock),
    [products, activeBranchId]
  );

  const rangeMultiplier = dateRange === 'today' ? 1 : dateRange === 'week' ? 6 : 24;
  const baseRevenueToday = useMemo(() => {
    const barberRev = branchBarbers.reduce((sum, b) => sum + b.revenueToday, 0);
    const salesRev = branchSales.reduce((sum, s) => sum + s.total, 0);
    return Math.max(barberRev, salesRev);
  }, [branchBarbers, branchSales]);

  const displayedRevenue = baseRevenueToday * rangeMultiplier;
  const displayedAppointmentsCount = branchAppointments.length * rangeMultiplier;
  const avgTicket =
    branchAppointments.length > 0
      ? Math.round(
          branchAppointments.reduce((sum, a) => sum + a.price, 0) / branchAppointments.length
        )
      : 420;

  const activeBarbersCount = branchBarbers.filter((b) => b.status !== 'off').length;

  const [formattedToday, setFormattedToday] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormattedToday(
      formatDate(new Date(), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    );
  }, [formatDate]);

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

  const barberStatusLabel = (status: BarberStatus): string => {
    switch (status) {
      case 'available':
        return t('status_available');
      case 'busy':
        return t('status_busy');
      case 'break':
        return t('status_break');
      case 'off':
        return t('status_off');
    }
  };

  // Chart calculations
  const chartData = REVENUE_SERIES[chartPeriod];
  const chartLabels = locale === 'es' ? chartData.labelsEs : chartData.labelsEn;
  const chartTotal = chartData.values.reduce((s, v) => s + v, 0);
  const maxVal = Math.max(...chartData.values);
  const minVal = Math.min(...chartData.values) * 0.7;
  const svgWidth = 640;
  const svgHeight = 200;
  const padLeft = 52;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 28;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const points = chartData.values.map((val, idx) => {
    const x =
      chartData.values.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (chartData.values.length - 1)) * plotW;
    const norm = (val - minVal) / (maxVal - minVal || 1);
    const y = padTop + plotH - norm * plotH;
    return { x, y, val, label: chartLabels[idx] };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(
          1
        )} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  // Service mix breakdown for Donut
  const serviceMix = useMemo(() => {
    const categories = [
      {
        key: 'haircut',
        label: locale === 'es' ? 'Cortes' : 'Haircuts',
        color: '#C47B4A',
        pct: 48,
      },
      {
        key: 'combo',
        label: locale === 'es' ? 'Paquetes' : 'Combos',
        color: '#4E9B78',
        pct: 28,
      },
      {
        key: 'beard',
        label: locale === 'es' ? 'Barba' : 'Beard',
        color: '#D9A441',
        pct: 16,
      },
      {
        key: 'treatment',
        label: locale === 'es' ? 'Tratamientos' : 'Treatments',
        color: '#A7A19A',
        pct: 8,
      },
    ];
    return categories;
  }, [locale]);

  const openQuickModal = () => {
    setFormCustomerId(branchCustomers[0]?.id ?? customers[0]?.id ?? '');
    setFormBarberId(branchBarbers[0]?.id ?? barbers[0]?.id ?? '');
    setFormServiceId(services.find((s) => s.active)?.id ?? '');
    setFormTime('15:00');
    setFormNotes('');
    setIsModalOpen(true);
  };

  const handleCreateAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    const customer = customers.find((c) => c.id === formCustomerId);
    const barber = barbers.find((b) => b.id === formBarberId);
    const service = services.find((s) => s.id === formServiceId);
    if (!customer || !barber || !service) return;

    addAppointment({
      branchId: activeBranchId,
      date: new Date().toISOString().slice(0, 10),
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

  const columns: DataTableColumn<Appointment>[] = [
    {
      key: 'time',
      header: t('col_time'),
      className: 'tabular-nums font-medium',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-[#F4EFE8]">
          <Clock className="w-3.5 h-3.5 text-[#C47B4A]" aria-hidden="true" />
          {row.time}
        </span>
      ),
    },
    {
      key: 'customer',
      header: t('col_customer'),
      render: (row) => <span className="font-medium text-[#F4EFE8]">{row.customerName}</span>,
    },
    {
      key: 'service',
      header: `${t('col_service')} / ${t('col_barber')}`,
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-[#F4EFE8] font-medium">{row.serviceName}</span>
          <span className="text-xs text-[#A7A19A]">{row.barberName}</span>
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
        <Badge variant={APPOINTMENT_STATUS_BADGE[row.status]} dot>
          {statusLabel(row.status)}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: locale === 'es' ? 'Acción' : 'Action',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5 justify-end">
          {(row.status === 'pending' || row.status === 'confirmed') && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => updateAppointmentStatus(row.id, 'in_progress')}
              leftIcon={<Play className="w-3 h-3 text-[#C47B4A]" />}
            >
              {locale === 'es' ? 'Iniciar' : 'Start'}
            </Button>
          )}
          {row.status === 'in_progress' && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => updateAppointmentStatus(row.id, 'completed')}
              leftIcon={<CheckCircle2 className="w-3 h-3" />}
            >
              {locale === 'es' ? 'Completar' : 'Complete'}
            </Button>
          )}
          {row.status === 'completed' && (
            <Link
              href="/pos"
              className="inline-flex items-center justify-center rounded-[10px] transition-all duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717] bg-transparent text-[#A7A19A] hover:text-[#F4EFE8] hover:bg-[#303030] border border-transparent font-medium h-8 px-3 text-xs gap-1.5"
            >
              {locale === 'es' ? 'Cobrar' : 'Checkout'}
            </Link>
          )}
        </div>
      ),
    },
  ];

  const comparisonLabel =
    dateRange === 'today'
      ? locale === 'es'
        ? 'vs. ayer'
        : 'vs. yesterday'
      : dateRange === 'week'
      ? locale === 'es'
        ? 'vs. sem. anterior'
        : 'vs. last week'
      : locale === 'es'
      ? 'vs. mes anterior'
      : 'vs. last month';

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome & Date Range Header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-headline text-[26px] leading-[32px] font-bold tracking-[-0.5px] text-[#F4EFE8]">
              {locale === 'es' ? 'Buenos días, Administrador' : 'Good morning, Manager'}
            </h1>
            <Badge variant="neutral" className="uppercase tracking-wider text-[11px]">
              {activeBranch.name}
            </Badge>
          </div>
          <p className="text-sm text-[#A7A19A] capitalize">{formattedToday}</p>
        </div>

        {/* Date Range Selector */}
        <div
          role="group"
          aria-label={locale === 'es' ? 'Rango de fechas' : 'Date range'}
          className="inline-flex items-center p-1 rounded-[10px] bg-[#252525] border border-[#383838] self-start md:self-auto"
        >
          {(
            [
              { key: 'today', es: 'Hoy', en: 'Today' },
              { key: 'week', es: 'Esta semana', en: 'This week' },
              { key: 'month', es: 'Este mes', en: 'This month' },
            ] as const
          ).map((item) => {
            const active = dateRange === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setDateRange(item.key)}
                className={[
                  'px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors duration-120 cursor-pointer',
                  active
                    ? 'bg-[#303030] text-[#F4EFE8] border border-[#383838]'
                    : 'text-[#A7A19A] hover:text-[#F4EFE8]',
                ].join(' ')}
              >
                {locale === 'es' ? item.es : item.en}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section
        aria-label={locale === 'es' ? 'Indicadores clave' : 'Key metrics'}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6"
      >
        <Link href="/reportes" className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] rounded-[14px]">
          <KpiCard
            title={t('kpi_revenue_today')}
            value={formatCurrency(displayedRevenue)}
            delta="+12.5%"
            deltaTone="positive"
            subtitle={comparisonLabel}
            icon={<DollarSign className="w-5 h-5" />}
            className="h-full hover:border-[#C47B4A]/70 transition-colors"
          />
        </Link>
        <Link href="/agenda" className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] rounded-[14px]">
          <KpiCard
            title={t('kpi_appointments_today')}
            value={displayedAppointmentsCount}
            delta="+3"
            deltaTone="positive"
            subtitle={
              locale === 'es'
                ? `${branchAppointments.filter((a) => a.status === 'confirmed').length} confirmadas`
                : `${branchAppointments.filter((a) => a.status === 'confirmed').length} confirmed`
            }
            icon={<Calendar className="w-5 h-5" />}
            className="h-full hover:border-[#C47B4A]/70 transition-colors"
          />
        </Link>
        <Link href="/clientes" className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] rounded-[14px]">
          <KpiCard
            title={locale === 'es' ? 'Ticket promedio' : 'Average ticket'}
            value={formatCurrency(avgTicket)}
            delta="+3.1%"
            deltaTone="positive"
            subtitle={`${branchCustomers.length} ${locale === 'es' ? 'clientes activos' : 'active customers'}`}
            icon={<TrendingUp className="w-5 h-5" />}
            className="h-full hover:border-[#C47B4A]/70 transition-colors"
          />
        </Link>
        <Link href="/caja" className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] rounded-[14px]">
          <KpiCard
            title={t('kpi_cash_balance')}
            value={formatCurrency(cashRegister.currentBalance)}
            delta={cashRegister.isOpen ? t('cash_status_open') : t('cash_status_closed')}
            deltaTone={cashRegister.isOpen ? 'positive' : 'negative'}
            subtitle={`${activeBarbersCount}/${branchBarbers.length} ${
              locale === 'es' ? 'barberos activos' : 'active barbers'
            }`}
            icon={<Wallet className="w-5 h-5" />}
            className="h-full hover:border-[#C47B4A]/70 transition-colors"
          />
        </Link>
      </section>

      {/* Revenue Overview (8 cols) + Sales by Service (4 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8 flex flex-col gap-4">
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div>
              <CardTitle className="text-lg">
                {locale === 'es' ? 'Resumen de ingresos' : 'Revenue overview'}
              </CardTitle>
              <p className="text-xs text-[#A7A19A] mt-0.5 tabular-nums">
                {locale === 'es' ? 'Tendencia acumulada' : 'Cumulative trend'} ·{' '}
                <span className="text-[#F4EFE8] font-medium">{formatCurrency(chartTotal)}</span>
              </p>
            </div>
            <div
              role="group"
              aria-label={locale === 'es' ? 'Periodo de gráfica' : 'Chart period'}
              className="inline-flex items-center p-1 rounded-[10px] bg-[#171717] border border-[#383838] self-start sm:self-auto"
            >
              {(['7D', '30D', '90D', '1Y'] as const).map((period) => {
                const active = chartPeriod === period;
                return (
                  <button
                    key={period}
                    type="button"
                    onClick={() => {
                      setChartPeriod(period);
                      setHoveredPoint(null);
                    }}
                    className={[
                      'px-2.5 py-1 rounded-[6px] text-xs font-medium transition-colors duration-120 cursor-pointer tabular-nums',
                      active
                        ? 'bg-[#C47B4A] text-[#171717]'
                        : 'text-[#A7A19A] hover:text-[#F4EFE8]',
                    ].join(' ')}
                  >
                    {period}
                  </button>
                );
              })}
            </div>
          </CardHeader>

          {/* Dark Chart Canvas */}
          <div className="relative bg-[#171717] border border-[#2B2B2B] rounded-[10px] p-4">
            {hoveredPoint && (
              <div className="mb-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-[6px] bg-[#303030] border border-[#383838] text-xs text-[#F4EFE8] tabular-nums">
                <span className="text-[#A7A19A]">{hoveredPoint.label}:</span>
                <span className="font-semibold text-[#C47B4A]">
                  {formatCurrency(hoveredPoint.value)}
                </span>
              </div>
            )}
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-52 overflow-visible"
              role="img"
              aria-label={locale === 'es' ? 'Gráfica de ingresos' : 'Revenue chart'}
            >
              <defs>
                <linearGradient id="copperAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C47B4A" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#C47B4A" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Horizontal Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((step, i) => {
                const y = padTop + step * plotH;
                const valLabel = Math.round(maxVal - step * (maxVal - minVal));
                return (
                  <g key={i}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke="#2B2B2B"
                      strokeWidth="1"
                    />
                    <text
                      x={4}
                      y={y + 4}
                      fill="#A7A19A"
                      fontSize="11"
                      className="tabular-nums"
                    >
                      ${Math.round(valLabel / 1000)}k
                    </text>
                  </g>
                );
              })}
              {/* Area & Line */}
              <path d={areaPath} fill="url(#copperAreaGradient)" />
              <path
                d={linePath}
                fill="none"
                stroke="#C47B4A"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Data Points + X Labels */}
              {points.map((pt, idx) => (
                <g key={pt.label}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredPoint?.index === idx ? 6 : 4}
                    fill="#171717"
                    stroke="#C47B4A"
                    strokeWidth="2.5"
                    className="cursor-pointer transition-all"
                    onMouseEnter={() =>
                      setHoveredPoint({ index: idx, label: pt.label, value: pt.val })
                    }
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                  <text
                    x={pt.x}
                    y={svgHeight - 6}
                    textAnchor="middle"
                    fill="#A7A19A"
                    fontSize="11"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </Card>

        {/* Sales by Service Donut */}
        <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
          <CardHeader>
            <div>
              <CardTitle className="text-lg">
                {locale === 'es' ? 'Ventas por servicio' : 'Sales by service'}
              </CardTitle>
              <p className="text-xs text-[#A7A19A] mt-0.5">
                {locale === 'es' ? 'Distribución de ingresos' : 'Revenue breakdown'}
              </p>
            </div>
          </CardHeader>

          <div className="flex items-center justify-center py-2">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#303030"
                  strokeWidth="14"
                />
                {(() => {
                  const circumference = 2 * Math.PI * 46;
                  let offset = 0;
                  return serviceMix.map((cat) => {
                    const segLength = (cat.pct / 100) * circumference;
                    const dashArray = `${segLength} ${circumference - segLength}`;
                    const dashOffset = -offset;
                    offset += segLength;
                    return (
                      <circle
                        key={cat.key}
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke={cat.color}
                        strokeWidth="14"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                      />
                    );
                  });
                })()}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] text-[#A7A19A]">
                  {locale === 'es' ? 'Servicios' : 'Services'}
                </span>
                <span className="font-headline text-lg font-bold text-[#F4EFE8] tabular-nums">
                  {services.filter((s) => s.active).length}
                </span>
              </div>
            </div>
          </div>

          <CardContent className="flex flex-col gap-2.5">
            {serviceMix.map((cat) => (
              <div key={cat.key} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  />
                  <span className="text-[#F4EFE8]">{cat.label}</span>
                </div>
                <span className="text-[#A7A19A] font-medium tabular-nums">{cat.pct}%</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* Today's Appointments (8 cols) + Quick Actions & Top Barbers (4 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card padding="none" className="lg:col-span-8 overflow-hidden">
          <CardHeader className="px-6 py-4 border-b border-[#383838]">
            <div>
              <CardTitle>{t('upcoming_appointments')}</CardTitle>
              <p className="text-xs text-[#A7A19A] mt-0.5 tabular-nums">
                {branchAppointments.length}{' '}
                {locale === 'es' ? 'citas registradas hoy' : 'appointments scheduled today'}
              </p>
            </div>
            <Link
              href="/agenda"
              className="text-xs font-medium text-[#C47B4A] hover:text-[#D48B5A] transition-colors"
            >
              {t('action_view_all')}
            </Link>
          </CardHeader>
          <DataTable
            columns={columns}
            data={branchAppointments}
            keyExtractor={(row) => row.id}
            emptyMessage={t('table_empty')}
            className="border-0 rounded-none"
          />
        </Card>

        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Quick Actions */}
          <Card className="flex flex-col gap-4">
            <CardHeader>
              <CardTitle>{locale === 'es' ? 'Acciones rápidas' : 'Quick actions'}</CardTitle>
            </CardHeader>
            <div className="flex flex-col gap-2.5">
              <Button
                variant="primary"
                className="w-full justify-start"
                onClick={openQuickModal}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                {t('action_new_appointment')}
              </Button>
              <Link
                href="/pos"
                className="w-full inline-flex items-center justify-start rounded-[10px] transition-all duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717] bg-[#303030] text-[#F4EFE8] border border-[#383838] hover:bg-[#252525] hover:border-[#C47B4A]/60 font-medium h-10 px-4 text-sm gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-[#C47B4A]" />
                {t('action_new_sale')}
              </Link>
              <Link
                href="/clientes"
                className="w-full inline-flex items-center justify-start rounded-[10px] transition-all duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C47B4A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717] bg-[#303030] text-[#F4EFE8] border border-[#383838] hover:bg-[#252525] hover:border-[#C47B4A]/60 font-medium h-10 px-4 text-sm gap-2"
              >
                <UserPlus className="w-4 h-4 text-[#C47B4A]" />
                {t('action_add_customer')}
              </Link>
            </div>
            {lowStockProducts.length > 0 && (
              <Link
                href="/inventario"
                className="mt-1 p-3 rounded-[10px] bg-[#382C16]/60 border border-[#D9A441]/40 flex items-center justify-between text-xs hover:border-[#D9A441] transition-colors"
              >
                <span className="text-[#D9A441] font-medium">
                  {locale === 'es'
                    ? `${lowStockProducts.length} producto(s) con stock bajo`
                    : `${lowStockProducts.length} low-stock product(s)`}
                </span>
                <span className="text-[#F4EFE8] underline">
                  {locale === 'es' ? 'Revisar' : 'Review'}
                </span>
              </Link>
            )}
          </Card>

          {/* Top Barbers */}
          <Card className="flex flex-col gap-4">
            <CardHeader>
              <CardTitle>{locale === 'es' ? 'Equipo en sucursal' : 'Branch barbers'}</CardTitle>
              <Link
                href="/personal"
                className="text-xs font-medium text-[#C47B4A] hover:text-[#D48B5A] transition-colors"
              >
                {t('action_view_all')}
              </Link>
            </CardHeader>
            <div className="flex flex-col gap-3">
              {branchBarbers.map((barber) => (
                <div
                  key={barber.id}
                  className="p-3 rounded-[10px] bg-[#171717] border border-[#2B2B2B] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#3D2719] border border-[#C47B4A]/50 flex items-center justify-center text-xs font-semibold text-[#C47B4A] shrink-0">
                      {barber.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4EFE8] truncate">{barber.name}</p>
                      <p className="text-xs text-[#A7A19A] truncate">
                        {locale === 'es' ? barber.role : barber.roleEn}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant={BARBER_STATUS_BADGE[barber.status]} dot>
                      {barberStatusLabel(barber.status)}
                    </Badge>
                    <span className="text-xs text-[#A7A19A] tabular-nums">
                      {formatCurrency(barber.revenueToday)} · {barber.completedToday}{' '}
                      <Scissors className="w-3 h-3 inline text-[#C47B4A]" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              ))}
              {branchBarbers.length === 0 && (
                <p className="text-xs text-[#A7A19A] text-center py-4">
                  <Users className="w-4 h-4 inline mr-1" aria-hidden="true" />
                  {t('table_empty')}
                </p>
              )}
            </div>
          </Card>
        </div>
      </section>

      {/* Quick New Appointment Modal */}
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
            <Button type="submit" form="quick-appointment-form" variant="primary">
              {t('action_save')}
            </Button>
          </>
        }
      >
        <form id="quick-appointment-form" onSubmit={handleCreateAppointment} className="flex flex-col gap-4">
          <Select
            label={t('col_customer')}
            value={formCustomerId}
            onChange={(e) => setFormCustomerId(e.target.value)}
            options={customers.map((c) => ({ value: c.id, label: c.name }))}
            required
          />
          <Select
            label={t('col_barber')}
            value={formBarberId}
            onChange={(e) => setFormBarberId(e.target.value)}
            options={barbers.map((b) => ({
              value: b.id,
              label: `${b.name} (${locale === 'es' ? b.role : b.roleEn})`,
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
          <Input
            label={t('col_time')}
            type="time"
            value={formTime}
            onChange={(e) => setFormTime(e.target.value)}
            required
          />
          <Input
            label={locale === 'es' ? 'Notas (opcional)' : 'Notes (optional)'}
            value={formNotes}
            onChange={(e) => setFormNotes(e.target.value)}
            placeholder={
              locale === 'es' ? 'Preferencias de corte o barba...' : 'Cut or beard preferences...'
            }
          />
        </form>
      </Modal>
    </div>
  );
}
