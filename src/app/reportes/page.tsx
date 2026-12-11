'use client';

import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  DollarSign,
  Download,
  Scissors,
  TrendingUp,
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
  KpiCard,
  Select,
  type DataTableColumn,
} from '@/components/ui';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import type { BranchId } from '@/types/barberos';

interface BarberProductivityRow {
  id: string;
  name: string;
  branchName: string;
  servicesCount: number;
  grossRevenue: number;
  commissionRate: number;
  commissionAmount: number;
  netContribution: number;
  avgTicket: number;
}

const WEEKLY_SERIES = [
  { dayEs: 'Lun', dayEn: 'Mon', revenue: 4200, profit: 2450 },
  { dayEs: 'Mar', dayEn: 'Tue', revenue: 5100, profit: 2980 },
  { dayEs: 'Mié', dayEn: 'Wed', revenue: 4850, profit: 2810 },
  { dayEs: 'Jue', dayEn: 'Thu', revenue: 6300, profit: 3690 },
  { dayEs: 'Vie', dayEn: 'Fri', revenue: 7900, profit: 4620 },
  { dayEs: 'Sáb', dayEn: 'Sat', revenue: 9400, profit: 5510 },
];

export default function ReportesPage() {
  const { locale, formatCurrency } = useLocale();
  const { branches, barbers, sales, cashRegister, commissions } = useBarberOS();
  const isEs = locale === 'es';

  const [branchFilter, setBranchFilter] = useState<'all' | BranchId>('all');

  const branchMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const b of branches) map[b.id] = b.name;
    return map;
  }, [branches]);

  const filteredSales = useMemo(
    () => sales.filter((s) => branchFilter === 'all' || s.branchId === branchFilter),
    [sales, branchFilter]
  );

  const productivityRows = useMemo<BarberProductivityRow[]>(() => {
    return barbers
      .filter((b) => branchFilter === 'all' || b.branchId === branchFilter)
      .map((b) => {
        const comm = commissions.find((c) => c.barberId === b.id);
        const grossRevenue = comm?.grossRevenue ?? b.revenueToday;
        const servicesCount = comm?.servicesCount ?? b.completedToday;
        const commissionAmount =
          comm?.commissionAmount ?? Math.round(grossRevenue * b.commissionRate);
        const netContribution = grossRevenue - commissionAmount;
        const avgTicket = servicesCount > 0 ? Math.round(grossRevenue / servicesCount) : 0;
        return {
          id: b.id,
          name: b.name,
          branchName: branchMap[b.branchId] ?? b.branchId,
          servicesCount,
          grossRevenue,
          commissionRate: b.commissionRate,
          commissionAmount,
          netContribution,
          avgTicket,
        };
      });
  }, [barbers, branchFilter, commissions, branchMap]);

  const financialSummary = useMemo(() => {
    const barberGross = productivityRows.reduce((acc, r) => acc + r.grossRevenue, 0);
    const totalCommissions = productivityRows.reduce((acc, r) => acc + r.commissionAmount, 0);
    const totalServices = productivityRows.reduce((acc, r) => acc + r.servicesCount, 0);
    const posExtra = filteredSales.reduce((acc, s) => acc + s.total, 0);
    const grossRevenue = Math.max(barberGross, posExtra);
    const netProfit = grossRevenue - totalCommissions;
    const marginPct = grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 100) : 0;
    const avgTicket = totalServices > 0 ? Math.round(grossRevenue / totalServices) : 0;

    return {
      grossRevenue,
      totalCommissions,
      netProfit,
      marginPct,
      totalServices,
      avgTicket,
    };
  }, [productivityRows, filteredSales]);

  const paymentBreakdown = useMemo(() => {
    const cashFromSales = filteredSales
      .filter((s) => s.paymentMethod === 'cash')
      .reduce((acc, s) => acc + s.total, 0);
    const cardFromSales = filteredSales
      .filter((s) => s.paymentMethod === 'card')
      .reduce((acc, s) => acc + s.total, 0);
    const transferFromSales = filteredSales
      .filter((s) => s.paymentMethod === 'transfer')
      .reduce((acc, s) => acc + s.total, 0);

    const cashTotal =
      branchFilter === 'all' || branchFilter === cashRegister.branchId
        ? Math.max(cashRegister.currentBalance - cashRegister.openingBalance, cashFromSales)
        : cashFromSales;
    const cardTotal =
      branchFilter === 'all' || branchFilter === cashRegister.branchId
        ? Math.max(cashRegister.cardTotal, cardFromSales)
        : cardFromSales;
    const transferTotal =
      branchFilter === 'all' || branchFilter === cashRegister.branchId
        ? Math.max(cashRegister.transferTotal, transferFromSales)
        : transferFromSales;

    const total = Math.max(1, cashTotal + cardTotal + transferTotal);
    return [
      {
        key: 'cash',
        label: isEs ? 'Efectivo' : 'Cash',
        amount: cashTotal,
        pct: Math.round((cashTotal / total) * 100),
        color: 'bg-[#4E9B78]',
      },
      {
        key: 'card',
        label: isEs ? 'Tarjeta' : 'Card',
        amount: cardTotal,
        pct: Math.round((cardTotal / total) * 100),
        color: 'bg-[#C47B4A]',
      },
      {
        key: 'transfer',
        label: isEs ? 'Transferencia' : 'Transfer',
        amount: transferTotal,
        pct: Math.round((transferTotal / total) * 100),
        color: 'bg-[#D9A441]',
      },
    ];
  }, [filteredSales, cashRegister, branchFilter, isEs]);

  const maxWeeklyRevenue = useMemo(
    () => Math.max(...WEEKLY_SERIES.map((d) => d.revenue)),
    []
  );

  const handleDownloadCsv = () => {
    const headers = isEs
      ? [
          'Barbero',
          'Sucursal',
          'Servicios',
          'Ingreso Bruto (MXN)',
          'Comisión %',
          'Comisión (MXN)',
          'Utilidad Neta (MXN)',
          'Ticket Promedio (MXN)',
        ]
      : [
          'Barber',
          'Branch',
          'Services',
          'Gross Revenue (MXN)',
          'Commission %',
          'Commission (MXN)',
          'Net Contribution (MXN)',
          'Average Ticket (MXN)',
        ];

    const csvRows = productivityRows.map((r) => [
      `"${r.name}"`,
      `"${r.branchName}"`,
      r.servicesCount,
      r.grossRevenue,
      `${Math.round(r.commissionRate * 100)}%`,
      r.commissionAmount,
      r.netContribution,
      r.avgTicket,
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...csvRows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `barberos-reporte-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const columns: DataTableColumn<BarberProductivityRow>[] = [
    {
      key: 'name',
      header: isEs ? 'Barbero' : 'Barber',
      render: (r) => (
        <div>
          <p className="font-medium text-[#F4EFE8]">{r.name}</p>
          <p className="text-xs text-[#A7A19A]">{r.branchName}</p>
        </div>
      ),
    },
    {
      key: 'services',
      header: isEs ? 'Servicios' : 'Services',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.servicesCount}</span>,
    },
    {
      key: 'gross',
      header: isEs ? 'Ingreso bruto' : 'Gross revenue',
      align: 'right',
      render: (r) => <span className="tabular-nums">{formatCurrency(r.grossRevenue)}</span>,
    },
    {
      key: 'commission',
      header: isEs ? 'Comisión' : 'Commission',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums text-[#D9A441]">
          {formatCurrency(r.commissionAmount)} ({Math.round(r.commissionRate * 100)}%)
        </span>
      ),
    },
    {
      key: 'net',
      header: isEs ? 'Contribución neta' : 'Net contribution',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums font-semibold text-[#4E9B78]">
          {formatCurrency(r.netContribution)}
        </span>
      ),
    },
    {
      key: 'avg',
      header: isEs ? 'Ticket promedio' : 'Avg ticket',
      align: 'right',
      render: (r) => <span className="tabular-nums">{formatCurrency(r.avgTicket)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-bold text-[#F4EFE8] tracking-[-0.4px]">
            {isEs ? 'Reportes y Finanzas' : 'Reports & Financials'}
          </h1>
          <p className="text-sm text-[#A7A19A] mt-1">
            {isEs
              ? 'Rentabilidad, productividad por barbero y desglose de métodos de pago'
              : 'Profitability, barber productivity, and payment method breakdown'}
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
            variant="primary"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleDownloadCsv}
          >
            {isEs ? 'Descargar CSV' : 'Download CSV'}
          </Button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title={isEs ? 'Ingresos brutos (hoy)' : 'Gross revenue (today)'}
          value={formatCurrency(financialSummary.grossRevenue)}
          delta="+12.4%"
          deltaTone="positive"
          icon={<DollarSign className="w-5 h-5" />}
        />
        <KpiCard
          title={isEs ? 'Utilidad neta estimada' : 'Estimated net profit'}
          value={formatCurrency(financialSummary.netProfit)}
          delta={`${financialSummary.marginPct}% ${isEs ? 'margen' : 'margin'}`}
          deltaTone="positive"
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <KpiCard
          title={isEs ? 'Ticket promedio' : 'Average ticket'}
          value={formatCurrency(financialSummary.avgTicket)}
          delta={`${financialSummary.totalServices} ${isEs ? 'servicios' : 'services'}`}
          deltaTone="neutral"
          icon={<Scissors className="w-5 h-5" />}
        />
        <KpiCard
          title={isEs ? 'Comisiones devengadas' : 'Earned commissions'}
          value={formatCurrency(financialSummary.totalCommissions)}
          delta={isEs ? 'Nómina variable' : 'Variable payroll'}
          deltaTone="neutral"
          icon={<CreditCard className="w-5 h-5" />}
        />
      </div>

      {/* Revenue Chart + Payment Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <CardHeader>
            <div>
              <CardTitle>
                {isEs
                  ? 'Ingresos y rentabilidad semanal'
                  : 'Weekly revenue & profitability'}
              </CardTitle>
              <CardDescription>
                {isEs
                  ? 'Comparativa diaria de venta bruta vs utilidad neta (MXN)'
                  : 'Daily gross sales vs net profit comparison (MXN)'}
              </CardDescription>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#A7A19A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#C47B4A]" />
                {isEs ? 'Ingreso' : 'Revenue'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#4E9B78]" />
                {isEs ? 'Utilidad' : 'Profit'}
              </span>
            </div>
          </CardHeader>

          <CardContent className="mt-6">
            <div className="grid grid-cols-6 gap-3 items-end h-52 pt-4">
              {WEEKLY_SERIES.map((item) => {
                const revPct = Math.round((item.revenue / maxWeeklyRevenue) * 100);
                const profPct = Math.round((item.profit / maxWeeklyRevenue) * 100);
                return (
                  <div
                    key={item.dayEs}
                    className="flex flex-col items-center gap-2 h-full justify-end"
                  >
                    <div className="w-full flex items-end justify-center gap-1.5 h-40">
                      <div
                        className="w-4 sm:w-6 rounded-t-[6px] bg-[#C47B4A] transition-all"
                        style={{ height: `${revPct}%` }}
                        title={`${isEs ? 'Ingreso' : 'Revenue'}: ${formatCurrency(item.revenue)}`}
                      />
                      <div
                        className="w-4 sm:w-6 rounded-t-[6px] bg-[#4E9B78] transition-all"
                        style={{ height: `${profPct}%` }}
                        title={`${isEs ? 'Utilidad' : 'Profit'}: ${formatCurrency(item.profit)}`}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-medium text-[#F4EFE8]">
                        {isEs ? item.dayEs : item.dayEn}
                      </p>
                      <p className="text-[11px] text-[#A7A19A] tabular-nums">
                        ${(item.revenue / 1000).toFixed(1)}k
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <div>
              <CardTitle>
                {isEs ? 'Métodos de pago' : 'Payment breakdown'}
              </CardTitle>
              <CardDescription>
                {isEs ? 'Distribución de ingresos' : 'Revenue distribution'}
              </CardDescription>
            </div>
            <Badge variant="primary">MXN</Badge>
          </CardHeader>

          <CardContent className="mt-5 space-y-5">
            {paymentBreakdown.map((pm) => (
              <div key={pm.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#F4EFE8] font-medium">{pm.label}</span>
                  <span className="tabular-nums text-[#A7A19A]">
                    <strong className="text-[#F4EFE8]">{formatCurrency(pm.amount)}</strong> ·{' '}
                    {pm.pct}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#171717] overflow-hidden border border-[#2B2B2B]">
                  <div
                    className={`h-full rounded-full ${pm.color}`}
                    style={{ width: `${pm.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Barber Productivity Table */}
      <div className="space-y-3">
        <h2 className="font-title text-base font-semibold text-[#F4EFE8]">
          {isEs ? 'Productividad por barbero' : 'Barber productivity'}
        </h2>
        <DataTable
          columns={columns}
          data={productivityRows}
          keyExtractor={(r) => r.id}
        />
      </div>
    </div>
  );
}
