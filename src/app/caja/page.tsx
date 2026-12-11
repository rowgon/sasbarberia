'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Calculator,
  CheckCircle2,
  CreditCard,
  Lock,
  LockOpen,
  Plus,
  Wallet,
} from 'lucide-react';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Input,
  KpiCard,
  Modal,
  Select,
  type DataTableColumn,
} from '@/components/ui';
import type { CashMovement, CashMovementType } from '@/types/barberos';

type MovementFilter = 'all' | 'inflow' | 'outflow' | 'sale';

export default function CajaPage() {
  const { locale, t, formatCurrency, formatDate } = useLocale();
  const {
    activeBranch,
    barbers,
    cashRegister,
    openCashRegister,
    closeCashRegister,
    addCashMovement,
  } = useBarberOS();

  const [movementFilter, setMovementFilter] = useState<MovementFilter>('all');
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [openRegisterModalOpen, setOpenRegisterModalOpen] = useState(false);

  // New movement form
  const [movKind, setMovKind] = useState<'deposit' | 'withdrawal'>('deposit');
  const [movAmount, setMovAmount] = useState('');
  const [movConcept, setMovConcept] = useState('');
  const [movUser, setMovUser] = useState(barbers[0]?.name ?? 'Mateo Silva');

  // Open register form
  const [openingInput, setOpeningInput] = useState('2500');
  const [openingUser, setOpeningUser] = useState(barbers[0]?.name ?? 'Mateo Silva');

  // Shift reconciliation (Arqueo)
  const [countedCashInput, setCountedCashInput] = useState<string>(
    String(cashRegister.currentBalance)
  );
  const [reconcileMessage, setReconcileMessage] = useState<string | null>(null);

  const filteredMovements = useMemo(() => {
    return cashRegister.movements.filter((m) => {
      if (movementFilter === 'all') return true;
      if (movementFilter === 'inflow') return m.type === 'deposit' || m.type === 'opening';
      if (movementFilter === 'outflow') return m.type === 'withdrawal' || m.amount < 0;
      if (movementFilter === 'sale') return m.type === 'sale';
      return true;
    });
  }, [cashRegister.movements, movementFilter]);

  const totalsSummary = useMemo(() => {
    let cashSales = 0;
    let deposits = 0;
    let withdrawals = 0;
    for (const m of cashRegister.movements) {
      if (m.type === 'sale') cashSales += m.amount;
      if (m.type === 'deposit') deposits += m.amount;
      if (m.type === 'withdrawal') withdrawals += Math.abs(m.amount);
    }
    const expectedCash = cashRegister.currentBalance;
    const totalShiftSales = cashSales + cashRegister.cardTotal + cashRegister.transferTotal;
    return {
      cashSales,
      deposits,
      withdrawals,
      expectedCash,
      totalShiftSales,
    };
  }, [cashRegister]);

  const countedCash = Number(countedCashInput) || 0;
  const difference = countedCash - totalsSummary.expectedCash;

  const handleAddMovement = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.abs(Number(movAmount) || 0);
    if (numericAmount <= 0 || !movConcept.trim()) return;

    const signedAmount = movKind === 'withdrawal' ? -numericAmount : numericAmount;
    addCashMovement({
      type: movKind,
      amount: signedAmount,
      concept: movConcept.trim(),
      conceptEn: movConcept.trim(),
      user: movUser,
    });

    setMovAmount('');
    setMovConcept('');
    setMovementModalOpen(false);
  };

  const handleOpenRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const initial = Math.max(0, Number(openingInput) || 0);
    openCashRegister(initial, openingUser);
    setCountedCashInput(String(initial));
    setReconcileMessage(null);
    setOpenRegisterModalOpen(false);
  };

  const handleCloseShift = () => {
    closeCashRegister(movUser);
    setReconcileMessage(
      locale === 'es'
        ? 'Corte de caja registrado y turno cerrado.'
        : 'Shift reconciliation saved and register closed.'
    );
  };

  const getMovementBadge = (type: CashMovementType) => {
    switch (type) {
      case 'opening':
        return (
          <Badge variant="primary">
            {locale === 'es' ? 'Apertura' : 'Opening'}
          </Badge>
        );
      case 'sale':
        return (
          <Badge variant="success">
            {locale === 'es' ? 'Venta' : 'Sale'}
          </Badge>
        );
      case 'deposit':
        return (
          <Badge variant="success">
            {locale === 'es' ? 'Ingreso' : 'Deposit'}
          </Badge>
        );
      case 'withdrawal':
        return (
          <Badge variant="danger">
            {locale === 'es' ? 'Retiro / Egreso' : 'Withdrawal'}
          </Badge>
        );
      case 'closing':
        return (
          <Badge variant="neutral">
            {locale === 'es' ? 'Cierre' : 'Closing'}
          </Badge>
        );
    }
  };

  const columns: DataTableColumn<CashMovement>[] = [
    {
      key: 'timestamp',
      header: t('col_time'),
      render: (row) => (
        <span className="text-xs text-[#A7A19A] tabular-nums">
          {formatDate(row.timestamp, { hour: '2-digit', minute: '2-digit' })}
        </span>
      ),
    },
    {
      key: 'type',
      header: locale === 'es' ? 'Tipo' : 'Type',
      render: (row) => getMovementBadge(row.type),
    },
    {
      key: 'concept',
      header: locale === 'es' ? 'Concepto' : 'Concept',
      render: (row) => (
        <span className="text-sm text-[#F4EFE8]">
          {locale === 'es' ? row.concept : row.conceptEn}
        </span>
      ),
    },
    {
      key: 'user',
      header: locale === 'es' ? 'Responsable' : 'User',
      render: (row) => <span className="text-xs text-[#A7A19A]">{row.user}</span>,
    },
    {
      key: 'amount',
      header: locale === 'es' ? 'Monto' : 'Amount',
      align: 'right',
      render: (row) => {
        const isNegative = row.amount < 0;
        const isZero = row.amount === 0;
        return (
          <span
            className={[
              'font-semibold tabular-nums inline-flex items-center gap-1',
              isZero
                ? 'text-[#A7A19A]'
                : isNegative
                  ? 'text-[#D65F5F]'
                  : 'text-[#4E9B78]',
            ].join(' ')}
          >
            {!isZero &&
              (isNegative ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownLeft className="w-3.5 h-3.5" />
              ))}
            {isNegative ? `-${formatCurrency(Math.abs(row.amount))}` : formatCurrency(row.amount)}
          </span>
        );
      },
    },
  ];

  const userOptions = barbers.map((b) => ({ value: b.name, label: b.name }));

  const filterTabs: { id: MovementFilter; label: string }[] = [
    { id: 'all', label: locale === 'es' ? 'Todos' : 'All' },
    { id: 'inflow', label: locale === 'es' ? 'Ingresos' : 'Inflows' },
    { id: 'outflow', label: locale === 'es' ? 'Retiros / Egresos' : 'Withdrawals' },
    { id: 'sale', label: locale === 'es' ? 'Ventas efectivo' : 'Cash sales' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-headline text-2xl font-bold text-[#F4EFE8] tracking-[-0.4px]">
              {locale === 'es' ? 'Caja y Cortes' : 'Cash Register & Shifts'}
            </h1>
            <Badge variant={cashRegister.isOpen ? 'success' : 'danger'} dot>
              {cashRegister.isOpen ? t('cash_status_open') : t('cash_status_closed')}
            </Badge>
          </div>
          <p className="text-sm text-[#A7A19A] mt-0.5">
            {locale === 'es'
              ? `Control de efectivo, movimientos y arqueo de turno · ${activeBranch.name}`
              : `Cash drawer control, movements & shift reconciliation · ${activeBranch.name}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {cashRegister.isOpen ? (
            <>
              <Button
                variant="secondary"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => setMovementModalOpen(true)}
              >
                {locale === 'es' ? 'Registrar movimiento' : 'Record movement'}
              </Button>
              <Button
                variant="danger"
                leftIcon={<Lock className="w-4 h-4" />}
                onClick={handleCloseShift}
              >
                {locale === 'es' ? 'Cerrar caja' : 'Close register'}
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              leftIcon={<LockOpen className="w-4 h-4" />}
              onClick={() => setOpenRegisterModalOpen(true)}
            >
              {locale === 'es' ? 'Abrir caja' : 'Open register'}
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title={t('cash_opening')}
          value={formatCurrency(cashRegister.openingBalance)}
          subtitle={`${locale === 'es' ? 'Abierta por' : 'Opened by'} ${cashRegister.openedBy}`}
          icon={<LockOpen className="w-5 h-5" />}
        />
        <KpiCard
          title={t('cash_current')}
          value={formatCurrency(cashRegister.currentBalance)}
          delta={
            totalsSummary.cashSales > 0
              ? `+${formatCurrency(totalsSummary.cashSales)} ${locale === 'es' ? 'ventas' : 'sales'}`
              : undefined
          }
          deltaTone="positive"
          icon={<Banknote className="w-5 h-5" />}
        />
        <KpiCard
          title={locale === 'es' ? 'Cobros con tarjeta' : 'Card payments'}
          value={formatCurrency(cashRegister.cardTotal)}
          subtitle={locale === 'es' ? 'Terminal punto de venta' : 'POS card terminal'}
          icon={<CreditCard className="w-5 h-5" />}
        />
        <KpiCard
          title={locale === 'es' ? 'Transferencias' : 'Bank transfers'}
          value={formatCurrency(cashRegister.transferTotal)}
          subtitle={locale === 'es' ? 'SPEI / Transferencia directa' : 'Direct bank transfer'}
          icon={<Wallet className="w-5 h-5" />}
        />
      </div>

      {/* Main Content: Movements Table + Shift Reconciliation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Movements Table (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-title text-base font-semibold text-[#F4EFE8]">
              {locale === 'es' ? 'Movimientos de caja' : 'Cash movements'}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {filterTabs.map((tab) => {
                const active = movementFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMovementFilter(tab.id)}
                    className={[
                      'px-3 py-1.5 rounded-[10px] text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-[#C47B4A] text-[#171717]'
                        : 'bg-[#252525] text-[#A7A19A] border border-[#383838] hover:text-[#F4EFE8]',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <DataTable
            columns={columns}
            data={filteredMovements}
            keyExtractor={(row) => row.id}
            emptyMessage={t('table_empty')}
          />
        </div>

        {/* Shift Reconciliation Summary (4 cols) */}
        <div className="lg:col-span-4">
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2B2B2B]">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#C47B4A]" />
                <h2 className="font-title text-base font-semibold text-[#F4EFE8]">
                  {locale === 'es' ? 'Arqueo y corte de turno' : 'Shift reconciliation'}
                </h2>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[#A7A19A]">
                <span>{t('cash_opening')}</span>
                <span className="tabular-nums text-[#F4EFE8]">
                  {formatCurrency(cashRegister.openingBalance)}
                </span>
              </div>
              <div className="flex justify-between text-[#A7A19A]">
                <span>{locale === 'es' ? '+ Ventas en efectivo' : '+ Cash sales'}</span>
                <span className="tabular-nums text-[#4E9B78]">
                  +{formatCurrency(totalsSummary.cashSales)}
                </span>
              </div>
              <div className="flex justify-between text-[#A7A19A]">
                <span>{locale === 'es' ? '+ Otros ingresos' : '+ Deposits'}</span>
                <span className="tabular-nums text-[#4E9B78]">
                  +{formatCurrency(totalsSummary.deposits)}
                </span>
              </div>
              <div className="flex justify-between text-[#A7A19A]">
                <span>{locale === 'es' ? '- Retiros / Egresos' : '- Withdrawals'}</span>
                <span className="tabular-nums text-[#D65F5F]">
                  -{formatCurrency(totalsSummary.withdrawals)}
                </span>
              </div>

              <div className="pt-2.5 border-t border-[#2B2B2B] flex justify-between font-semibold">
                <span className="text-[#F4EFE8]">
                  {locale === 'es' ? 'Efectivo esperado' : 'Expected cash'}
                </span>
                <span className="tabular-nums text-[#C47B4A]">
                  {formatCurrency(totalsSummary.expectedCash)}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-[#2B2B2B] space-y-3">
              <Input
                type="number"
                min={0}
                label={locale === 'es' ? 'Efectivo contado (arqueo)' : 'Counted cash'}
                value={countedCashInput}
                onChange={(e) => setCountedCashInput(e.target.value)}
                className="tabular-nums"
              />

              <div className="p-3 rounded-[10px] bg-[#171717] border border-[#383838] flex items-center justify-between">
                <span className="text-xs text-[#A7A19A]">
                  {locale === 'es' ? 'Diferencia' : 'Discrepancy'}
                </span>
                <span
                  className={[
                    'text-sm font-bold tabular-nums',
                    difference === 0
                      ? 'text-[#4E9B78]'
                      : difference > 0
                        ? 'text-[#D9A441]'
                        : 'text-[#D65F5F]',
                  ].join(' ')}
                >
                  {difference > 0 ? '+' : ''}
                  {formatCurrency(difference)}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-[#2B2B2B] space-y-2 text-xs">
              <div className="flex justify-between text-[#A7A19A]">
                <span>{locale === 'es' ? 'Total ventas del turno' : 'Total shift sales'}</span>
                <span className="font-semibold text-[#F4EFE8] tabular-nums">
                  {formatCurrency(totalsSummary.totalShiftSales)}
                </span>
              </div>
            </div>

            {reconcileMessage && (
              <div className="p-3 rounded-[10px] bg-[#171717] border border-[#4E9B78]/40 flex items-center gap-2 text-xs text-[#4E9B78]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{reconcileMessage}</span>
              </div>
            )}

            {cashRegister.isOpen ? (
              <Button
                variant="primary"
                className="w-full"
                leftIcon={<Lock className="w-4 h-4" />}
                onClick={handleCloseShift}
              >
                {locale === 'es' ? 'Confirmar corte y cerrar' : 'Confirm reconciliation & close'}
              </Button>
            ) : (
              <Button
                variant="secondary"
                className="w-full"
                leftIcon={<LockOpen className="w-4 h-4" />}
                onClick={() => setOpenRegisterModalOpen(true)}
              >
                {locale === 'es' ? 'Reabrir caja' : 'Reopen register'}
              </Button>
            )}
          </Card>
        </div>
      </div>

      {/* Modal: Register Cash Movement */}
      <Modal
        open={movementModalOpen}
        onClose={() => setMovementModalOpen(false)}
        title={locale === 'es' ? 'Registrar movimiento de caja' : 'Record cash movement'}
        description={
          locale === 'es'
            ? 'Ingresa depósitos de fondo, retiros o egresos operativos.'
            : 'Record cash deposits, withdrawals, or operating expenses.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setMovementModalOpen(false)}>
              {t('action_cancel')}
            </Button>
            <Button type="submit" form="cash-movement-form" variant="primary">
              {t('action_save')}
            </Button>
          </>
        }
      >
        <form id="cash-movement-form" onSubmit={handleAddMovement} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMovKind('deposit')}
              className={[
                'h-10 rounded-[10px] text-xs font-medium border flex items-center justify-center gap-2 cursor-pointer',
                movKind === 'deposit'
                  ? 'bg-[#3D2719] text-[#C47B4A] border-[#C47B4A]'
                  : 'bg-[#171717] text-[#A7A19A] border-[#383838]',
              ].join(' ')}
            >
              <ArrowDownLeft className="w-4 h-4" />
              {locale === 'es' ? 'Ingreso' : 'Deposit'}
            </button>
            <button
              type="button"
              onClick={() => setMovKind('withdrawal')}
              className={[
                'h-10 rounded-[10px] text-xs font-medium border flex items-center justify-center gap-2 cursor-pointer',
                movKind === 'withdrawal'
                  ? 'bg-[#3A1E1E] text-[#D65F5F] border-[#D65F5F]'
                  : 'bg-[#171717] text-[#A7A19A] border-[#383838]',
              ].join(' ')}
            >
              <ArrowUpRight className="w-4 h-4" />
              {locale === 'es' ? 'Retiro / Egreso' : 'Withdrawal'}
            </button>
          </div>

          <Input
            type="number"
            min={1}
            required
            label={locale === 'es' ? 'Monto (MXN)' : 'Amount (MXN)'}
            value={movAmount}
            onChange={(e) => setMovAmount(e.target.value)}
            placeholder="500"
            className="tabular-nums"
          />
          <Input
            required
            label={locale === 'es' ? 'Concepto' : 'Concept'}
            value={movConcept}
            onChange={(e) => setMovConcept(e.target.value)}
            placeholder={
              locale === 'es'
                ? 'Ej. Compra de navajas e insumos'
                : 'E.g. Razor blades & supplies purchase'
            }
          />
          <Select
            label={locale === 'es' ? 'Responsable' : 'Responsible'}
            value={movUser}
            onChange={(e) => setMovUser(e.target.value)}
            options={userOptions}
          />
        </form>
      </Modal>

      {/* Modal: Open Cash Register */}
      <Modal
        open={openRegisterModalOpen}
        onClose={() => setOpenRegisterModalOpen(false)}
        title={locale === 'es' ? 'Apertura de caja' : 'Open cash register'}
        description={
          locale === 'es'
            ? 'Define el fondo inicial en efectivo para iniciar el turno.'
            : 'Set the opening cash balance to start the shift.'
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpenRegisterModalOpen(false)}>
              {t('action_cancel')}
            </Button>
            <Button type="submit" form="open-register-form" variant="primary">
              {locale === 'es' ? 'Abrir caja' : 'Open register'}
            </Button>
          </>
        }
      >
        <form id="open-register-form" onSubmit={handleOpenRegister} className="space-y-4">
          <Input
            type="number"
            min={0}
            required
            label={t('cash_opening')}
            value={openingInput}
            onChange={(e) => setOpeningInput(e.target.value)}
            className="tabular-nums"
          />
          <Select
            label={locale === 'es' ? 'Responsable de apertura' : 'Opened by'}
            value={openingUser}
            onChange={(e) => setOpeningUser(e.target.value)}
            options={userOptions}
          />
        </form>
      </Modal>
    </div>
  );
}
