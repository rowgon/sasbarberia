'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Delete,
  Globe,
  LogIn,
  LogOut,
  MapPin,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, type BadgeVariant } from '@/components/ui';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import { getBranchQrToken, getSecondsUntilNextQrWindow } from '@/lib/qrToken';
import type { BarberStatus } from '@/types/barberos';

const BARBER_PINS: Record<string, string> = {
  '1001': 'barber-mateo',
  '2002': 'barber-carlos',
  '3003': 'barber-diego',
};

const BARBER_ID_TO_PIN: Record<string, string> = {
  'barber-mateo': '1001',
  'barber-carlos': '2002',
  'barber-diego': '3003',
};

const STATUS_BADGE: Record<BarberStatus, BadgeVariant> = {
  available: 'success',
  busy: 'primary',
  break: 'warning',
  off: 'neutral',
};

export default function KioscoPage() {
  const { locale, toggleLocale, t, formatDate } = useLocale();
  const {
    activeBranch,
    branches,
    setActiveBranchId,
    barbers,
    attendance,
    updateBarberStatus,
    toggleBarberAttendance,
  } = useBarberOS();

  const isEs = locale === 'es';
  const [now, setNow] = useState<Date | null>(null);
  const [mode, setMode] = useState<'pin' | 'qr'>('pin');
  const [pin, setPin] = useState<string>('');
  const [qrBarberId, setQrBarberId] = useState<string>(barbers[0]?.id ?? 'barber-mateo');
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const liveTime = useMemo(() => {
    if (!now) return '--:--:--';
    return now.toLocaleTimeString(isEs ? 'es-MX' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  }, [now, isEs]);

  const liveDate = useMemo(() => {
    if (!now) return '';
    return formatDate(now, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [now, formatDate]);

  const matchedBarber = useMemo(() => {
    if (mode === 'qr') {
      return barbers.find((b) => b.id === qrBarberId) ?? null;
    }
    if (pin.length < 4) return null;
    const id = BARBER_PINS[pin];
    return barbers.find((b) => b.id === id) ?? null;
  }, [mode, pin, qrBarberId, barbers]);

  const pinError = mode === 'pin' && pin.length === 4 && !matchedBarber;

  const handleDigit = (digit: string) => {
    setFeedback(null);
    setPin((prev) => (prev.length < 4 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    setFeedback(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setFeedback(null);
    setPin('');
  };

  const getStatusLabel = (status: BarberStatus) => {
    const map: Record<BarberStatus, string> = {
      available: t('status_available'),
      busy: t('status_busy'),
      break: t('status_break'),
      off: t('status_off'),
    };
    return map[status];
  };

  const handleAction = (action: 'checkin' | 'break' | 'checkout') => {
    if (!matchedBarber) return;
    const todayRec = attendance.find((a) => a.barberId === matchedBarber.id);
    const timeStr = (now ?? new Date()).toTimeString().slice(0, 5);

    if (action === 'checkin') {
      updateBarberStatus(matchedBarber.id, 'available');
      if (!todayRec || todayRec.checkOut) {
        toggleBarberAttendance(matchedBarber.id);
      }
      setFeedback({
        tone: 'success',
        message: isEs
          ? `Entrada registrada: ${matchedBarber.name} (${timeStr})`
          : `Check-in recorded: ${matchedBarber.name} (${timeStr})`,
      });
    } else if (action === 'break') {
      updateBarberStatus(matchedBarber.id, 'break');
      setFeedback({
        tone: 'warning',
        message: isEs
          ? `Descanso iniciado: ${matchedBarber.name} (${timeStr})`
          : `Break started: ${matchedBarber.name} (${timeStr})`,
      });
    } else {
      updateBarberStatus(matchedBarber.id, 'off');
      if (todayRec && !todayRec.checkOut) {
        toggleBarberAttendance(matchedBarber.id);
      }
      setFeedback({
        tone: 'success',
        message: isEs
          ? `Salida registrada: ${matchedBarber.name} (${timeStr})`
          : `Check-out recorded: ${matchedBarber.name} (${timeStr})`,
      });
    }

    if (mode === 'pin') {
      setPin('');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Kiosk Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-[14px] bg-[#FFFFFF] border border-[#E2E8F0]">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="primary" dot>
            <MapPin className="w-3.5 h-3.5" />
            {activeBranch.name}
          </Badge>
          <div className="flex items-center gap-1.5">
            {branches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveBranchId(b.id)}
                className={[
                  'px-2.5 py-1 rounded-[8px] text-xs font-medium transition-colors cursor-pointer',
                  activeBranch.id === b.id
                    ? 'bg-[#507DE9] text-white'
                    : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:text-[#111827]',
                ].join(' ')}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-5">
          <div className="text-left sm:text-right">
            <p className="font-headline text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums tracking-tight">
              {liveTime}
            </p>
            <p className="text-xs text-[#475569] capitalize">{liveDate}</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Globe className="w-4 h-4 text-[#507DE9]" />}
            onClick={toggleLocale}
          >
            {locale.toUpperCase()}
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          className={[
            'flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] border text-sm',
            feedback.tone === 'success'
              ? 'bg-[#ECFDF5] border-[#16A34A]/40 text-[#111827]'
              : 'bg-[#2E2719] border-[#D97706]/40 text-[#111827]',
          ].join(' ')}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                feedback.tone === 'success' ? 'text-[#16A34A]' : 'text-[#D97706]'
              }`}
            />
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs text-[#475569] hover:text-[#111827] cursor-pointer"
          >
            {t('action_close')}
          </button>
        </div>
      )}

      {/* Main Kiosk Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: PIN / QR Pad */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-wrap">
            <div>
              <CardTitle>
                {isEs ? 'Kiosco de Asistencia' : 'Attendance Kiosk'}
              </CardTitle>
              <p className="text-xs text-[#475569] mt-0.5">
                {isEs
                  ? 'Ingresa tu PIN de 4 dígitos o escanea tu código QR'
                  : 'Enter your 4-digit PIN or scan your QR code'}
              </p>
            </div>

            <div className="inline-flex rounded-[10px] bg-[#F8FAFC] p-1 border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => {
                  setMode('pin');
                  setFeedback(null);
                }}
                className={[
                  'px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors cursor-pointer',
                  mode === 'pin'
                    ? 'bg-[#507DE9] text-white'
                    : 'text-[#475569] hover:text-[#111827]',
                ].join(' ')}
              >
                {isEs ? 'PIN 4 dígitos' : '4-Digit PIN'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('qr');
                  setFeedback(null);
                }}
                className={[
                  'px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5',
                  mode === 'qr'
                    ? 'bg-[#507DE9] text-white'
                    : 'text-[#475569] hover:text-[#111827]',
                ].join(' ')}
              >
                <QrCode className="w-3.5 h-3.5" />
                QR
              </button>
            </div>
          </CardHeader>

          <CardContent className="mt-6">
            {mode === 'pin' ? (
              <div className="max-w-sm mx-auto space-y-5">
                {/* 4-dot PIN display */}
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center justify-center gap-4 py-3 px-6 rounded-[14px] bg-[#F8FAFC] border border-[#E2E8F0]">
                    {[0, 1, 2, 3].map((idx) => {
                      const filled = idx < pin.length;
                      return (
                        <span
                          key={idx}
                          className={[
                            'w-4 h-4 rounded-full transition-all duration-120',
                            filled
                              ? 'bg-[#507DE9] scale-110'
                              : 'bg-[#F1F5F9] border border-[#E2E8F0]',
                          ].join(' ')}
                        />
                      );
                    })}
                  </div>
                  {pinError && (
                    <p className="text-xs text-[#DC2626]">
                      {isEs
                        ? 'PIN no reconocido. Prueba 1001, 2002 o 3003.'
                        : 'PIN not recognized. Try 1001, 2002, or 3003.'}
                    </p>
                  )}
                </div>

                {/* Quick Demo PIN chips */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {barbers.map((b) => {
                    const demoPin = BARBER_ID_TO_PIN[b.id] ?? '1001';
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setPin(demoPin);
                          setFeedback(null);
                        }}
                        className="px-2.5 py-1 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#507DE9]/60 text-[11px] text-[#475569] hover:text-[#111827] transition-colors cursor-pointer tabular-nums"
                      >
                        {b.name.split(' ')[0]} · {demoPin}
                      </button>
                    );
                  })}
                </div>

                {/* Keypad */}
                <div className="grid grid-cols-3 gap-3">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigit(digit)}
                      className="h-14 rounded-[12px] bg-[#F1F5F9] border border-[#E2E8F0] hover:border-[#507DE9] hover:bg-[#E2E8F0] active:scale-[0.98] text-xl font-bold text-[#111827] tabular-nums transition-all cursor-pointer"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleClear}
                    className="h-14 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#507DE9]/60 text-xs font-semibold text-[#475569] hover:text-[#111827] transition-colors cursor-pointer"
                  >
                    {isEs ? 'Limpiar' : 'Clear'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    className="h-14 rounded-[12px] bg-[#F1F5F9] border border-[#E2E8F0] hover:border-[#507DE9] hover:bg-[#E2E8F0] active:scale-[0.98] text-xl font-bold text-[#111827] tabular-nums transition-all cursor-pointer"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label={isEs ? 'Borrar' : 'Backspace'}
                    className="h-14 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#507DE9]/60 flex items-center justify-center text-[#475569] hover:text-[#111827] transition-colors cursor-pointer"
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-5 py-2">
                <div className="p-5 rounded-[14px] bg-[#111827] text-[#F8FAFC] shadow-lg">
                  <svg
                    width="160"
                    height="160"
                    viewBox="0 0 160 160"
                    aria-label={isEs ? 'Código QR de asistencia' : 'Attendance QR code'}
                  >
                    <rect width="160" height="160" fill="#111827" />
                    {/* Corner finders */}
                    <rect x="10" y="10" width="40" height="40" fill="#F8FAFC" />
                    <rect x="16" y="16" width="28" height="28" fill="#111827" />
                    <rect x="22" y="22" width="16" height="16" fill="#F8FAFC" />

                    <rect x="110" y="10" width="40" height="40" fill="#F8FAFC" />
                    <rect x="116" y="16" width="28" height="28" fill="#111827" />
                    <rect x="122" y="22" width="16" height="16" fill="#F8FAFC" />

                    <rect x="10" y="110" width="40" height="40" fill="#F8FAFC" />
                    <rect x="16" y="116" width="28" height="28" fill="#111827" />
                    <rect x="22" y="122" width="16" height="16" fill="#F8FAFC" />

                    {/* Deterministic pattern */}
                    <rect x="64" y="16" width="12" height="12" fill="#F8FAFC" />
                    <rect x="84" y="16" width="12" height="12" fill="#F8FAFC" />
                    <rect x="64" y="36" width="24" height="12" fill="#507DE9" />
                    <rect x="16" y="64" width="16" height="12" fill="#F8FAFC" />
                    <rect x="44" y="64" width="28" height="28" fill="#F8FAFC" />
                    <rect x="84" y="64" width="16" height="16" fill="#507DE9" />
                    <rect x="112" y="64" width="32" height="12" fill="#F8FAFC" />
                    <rect x="64" y="104" width="20" height="16" fill="#F8FAFC" />
                    <rect x="96" y="96" width="24" height="24" fill="#F8FAFC" />
                    <rect x="64" y="132" width="32" height="12" fill="#F8FAFC" />
                    <rect x="112" y="128" width="28" height="16" fill="#507DE9" />
                  </svg>
                </div>

                <div className="text-center space-y-1.5">
                  <p className="text-xs font-medium text-[#507DE9] flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    {isEs ? 'Token QR rotativo (30s) ·' : 'Rotating QR token (30s) ·'} {activeBranch.name}
                  </p>
                  <p className="font-mono text-sm font-bold text-[#111827] bg-[#F1F5F9] border border-[#E2E8F0] px-3 py-1 rounded-[8px] inline-block tabular-nums">
                    {getBranchQrToken(activeBranch.id)} · {getSecondsUntilNextQrWindow()}s
                  </p>
                  <p className="text-xs text-[#475569]">
                    {isEs
                      ? 'Cambia cada 30 segundos para evitar capturas por WhatsApp. Selecciona un barbero para simular lectura:'
                      : 'Rotates every 30s to prevent photo sharing. Select a barber to simulate scan:'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {barbers.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setQrBarberId(b.id)}
                      className={[
                        'px-3 py-1.5 rounded-[10px] text-xs font-medium border transition-colors cursor-pointer',
                        qrBarberId === b.id
                          ? 'bg-[#EEF2FF] text-[#507DE9] border-[#507DE9]/50'
                          : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:text-[#111827]',
                      ].join(' ')}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Identified Barber + Check-In / Break / Check-Out */}
            <div className="mt-6 pt-5 border-t border-[#E2E8F0]">
              {matchedBarber ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#EEF2FF] border border-[#507DE9]/50 flex items-center justify-center text-sm font-bold text-[#507DE9]">
                        {matchedBarber.avatarInitials}
                      </div>
                      <div>
                        <p className="font-semibold text-[#111827]">{matchedBarber.name}</p>
                        <p className="text-xs text-[#475569]">
                          {isEs ? matchedBarber.role : matchedBarber.roleEn}
                        </p>
                      </div>
                    </div>
                    <Badge variant={STATUS_BADGE[matchedBarber.status]} dot>
                      {getStatusLabel(matchedBarber.status)}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Button
                      size="lg"
                      variant="primary"
                      leftIcon={<LogIn className="w-4 h-4" />}
                      onClick={() => handleAction('checkin')}
                    >
                      {isEs ? 'Entrada' : 'Check-In'}
                    </Button>
                    <Button
                      size="lg"
                      variant="secondary"
                      leftIcon={<Coffee className="w-4 h-4 text-[#D97706]" />}
                      onClick={() => handleAction('break')}
                    >
                      {isEs ? 'Descanso' : 'Break'}
                    </Button>
                    <Button
                      size="lg"
                      variant="danger"
                      leftIcon={<LogOut className="w-4 h-4" />}
                      onClick={() => handleAction('checkout')}
                    >
                      {isEs ? 'Salida' : 'Check-Out'}
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-center text-xs text-[#475569]">
                  {isEs
                    ? 'Ingresa un PIN válido de 4 dígitos para habilitar Entrada / Descanso / Salida.'
                    : 'Enter a valid 4-digit PIN to enable Check-In / Break / Check-Out.'}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right: Live Team Status Panel */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>
                {isEs ? 'Estado del equipo en vivo' : 'Live team status'}
              </CardTitle>
              <p className="text-xs text-[#475569] mt-0.5">
                {isEs
                  ? 'Actualización inmediata en todas las sucursales'
                  : 'Real-time status across branches'}
              </p>
            </div>
            <Badge variant="numeric">{barbers.length}</Badge>
          </CardHeader>

          <CardContent className="mt-4 space-y-3">
            {barbers.map((barber) => {
              const att = attendance.find((a) => a.barberId === barber.id);
              const branch = branches.find((br) => br.id === barber.branchId);
              return (
                <div
                  key={barber.id}
                  className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#EEF2FF] border border-[#507DE9]/40 flex items-center justify-center text-xs font-bold text-[#507DE9] shrink-0">
                      {barber.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[#111827] truncate">
                        {barber.name}
                      </p>
                      <p className="text-xs text-[#475569] truncate">
                        {branch?.name ?? barber.branchId}
                      </p>
                      <p className="text-[11px] text-[#475569] tabular-nums mt-0.5">
                        {att
                          ? `${isEs ? 'Entrada' : 'In'}: ${att.checkIn}${
                              att.checkOut ? ` · ${isEs ? 'Salida' : 'Out'}: ${att.checkOut}` : ''
                            }`
                          : isEs
                          ? 'Sin checada hoy'
                          : 'No clock-in today'}
                      </p>
                    </div>
                  </div>

                  <Badge variant={STATUS_BADGE[barber.status]} dot>
                    {getStatusLabel(barber.status)}
                  </Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
