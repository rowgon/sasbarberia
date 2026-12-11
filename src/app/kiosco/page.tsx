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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-[14px] bg-[#252525] border border-[#383838]">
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
                    ? 'bg-[#C47B4A] text-[#171717]'
                    : 'bg-[#171717] text-[#A7A19A] border border-[#383838] hover:text-[#F4EFE8]',
                ].join(' ')}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-5">
          <div className="text-left sm:text-right">
            <p className="font-headline text-2xl sm:text-3xl font-bold text-[#F4EFE8] tabular-nums tracking-tight">
              {liveTime}
            </p>
            <p className="text-xs text-[#A7A19A] capitalize">{liveDate}</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Globe className="w-4 h-4 text-[#C47B4A]" />}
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
              ? 'bg-[#1E2E26] border-[#4E9B78]/40 text-[#F4EFE8]'
              : 'bg-[#2E2719] border-[#D9A441]/40 text-[#F4EFE8]',
          ].join(' ')}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                feedback.tone === 'success' ? 'text-[#4E9B78]' : 'text-[#D9A441]'
              }`}
            />
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs text-[#A7A19A] hover:text-[#F4EFE8] cursor-pointer"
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
              <p className="text-xs text-[#A7A19A] mt-0.5">
                {isEs
                  ? 'Ingresa tu PIN de 4 dígitos o escanea tu código QR'
                  : 'Enter your 4-digit PIN or scan your QR code'}
              </p>
            </div>

            <div className="inline-flex rounded-[10px] bg-[#171717] p-1 border border-[#383838]">
              <button
                type="button"
                onClick={() => {
                  setMode('pin');
                  setFeedback(null);
                }}
                className={[
                  'px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors cursor-pointer',
                  mode === 'pin'
                    ? 'bg-[#C47B4A] text-[#171717]'
                    : 'text-[#A7A19A] hover:text-[#F4EFE8]',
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
                    ? 'bg-[#C47B4A] text-[#171717]'
                    : 'text-[#A7A19A] hover:text-[#F4EFE8]',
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
                  <div className="flex items-center justify-center gap-4 py-3 px-6 rounded-[14px] bg-[#171717] border border-[#383838]">
                    {[0, 1, 2, 3].map((idx) => {
                      const filled = idx < pin.length;
                      return (
                        <span
                          key={idx}
                          className={[
                            'w-4 h-4 rounded-full transition-all duration-120',
                            filled
                              ? 'bg-[#C47B4A] scale-110'
                              : 'bg-[#303030] border border-[#383838]',
                          ].join(' ')}
                        />
                      );
                    })}
                  </div>
                  {pinError && (
                    <p className="text-xs text-[#D65F5F]">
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
                        className="px-2.5 py-1 rounded-[8px] bg-[#171717] border border-[#2B2B2B] hover:border-[#C47B4A]/60 text-[11px] text-[#A7A19A] hover:text-[#F4EFE8] transition-colors cursor-pointer tabular-nums"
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
                      className="h-14 rounded-[12px] bg-[#303030] border border-[#383838] hover:border-[#C47B4A] hover:bg-[#383838] active:scale-[0.98] text-xl font-bold text-[#F4EFE8] tabular-nums transition-all cursor-pointer"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleClear}
                    className="h-14 rounded-[12px] bg-[#171717] border border-[#383838] hover:border-[#C47B4A]/60 text-xs font-semibold text-[#A7A19A] hover:text-[#F4EFE8] transition-colors cursor-pointer"
                  >
                    {isEs ? 'Limpiar' : 'Clear'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    className="h-14 rounded-[12px] bg-[#303030] border border-[#383838] hover:border-[#C47B4A] hover:bg-[#383838] active:scale-[0.98] text-xl font-bold text-[#F4EFE8] tabular-nums transition-all cursor-pointer"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label={isEs ? 'Borrar' : 'Backspace'}
                    className="h-14 rounded-[12px] bg-[#171717] border border-[#383838] hover:border-[#C47B4A]/60 flex items-center justify-center text-[#A7A19A] hover:text-[#F4EFE8] transition-colors cursor-pointer"
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-5 py-2">
                <div className="p-5 rounded-[14px] bg-[#F4EFE8] text-[#171717] shadow-lg">
                  <svg
                    width="160"
                    height="160"
                    viewBox="0 0 160 160"
                    aria-label={isEs ? 'Código QR de asistencia' : 'Attendance QR code'}
                  >
                    <rect width="160" height="160" fill="#F4EFE8" />
                    {/* Corner finders */}
                    <rect x="10" y="10" width="40" height="40" fill="#171717" />
                    <rect x="16" y="16" width="28" height="28" fill="#F4EFE8" />
                    <rect x="22" y="22" width="16" height="16" fill="#171717" />

                    <rect x="110" y="10" width="40" height="40" fill="#171717" />
                    <rect x="116" y="16" width="28" height="28" fill="#F4EFE8" />
                    <rect x="122" y="22" width="16" height="16" fill="#171717" />

                    <rect x="10" y="110" width="40" height="40" fill="#171717" />
                    <rect x="16" y="116" width="28" height="28" fill="#F4EFE8" />
                    <rect x="22" y="122" width="16" height="16" fill="#171717" />

                    {/* Deterministic pattern */}
                    <rect x="64" y="16" width="12" height="12" fill="#171717" />
                    <rect x="84" y="16" width="12" height="12" fill="#171717" />
                    <rect x="64" y="36" width="24" height="12" fill="#C47B4A" />
                    <rect x="16" y="64" width="16" height="12" fill="#171717" />
                    <rect x="44" y="64" width="28" height="28" fill="#171717" />
                    <rect x="84" y="64" width="16" height="16" fill="#C47B4A" />
                    <rect x="112" y="64" width="32" height="12" fill="#171717" />
                    <rect x="64" y="104" width="20" height="16" fill="#171717" />
                    <rect x="96" y="96" width="24" height="24" fill="#171717" />
                    <rect x="64" y="132" width="32" height="12" fill="#171717" />
                    <rect x="112" y="128" width="28" height="16" fill="#C47B4A" />
                  </svg>
                </div>

                <div className="text-center space-y-1">
                  <p className="text-xs font-medium text-[#C47B4A] flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    {isEs ? 'Token QR activo para' : 'Active QR token for'} {activeBranch.name}
                  </p>
                  <p className="text-xs text-[#A7A19A]">
                    {isEs
                      ? 'Selecciona un barbero para simular lectura de gafete QR:'
                      : 'Select a barber to simulate QR badge scan:'}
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
                          ? 'bg-[#3D2719] text-[#C47B4A] border-[#C47B4A]/50'
                          : 'bg-[#171717] text-[#A7A19A] border-[#383838] hover:text-[#F4EFE8]',
                      ].join(' ')}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Identified Barber + Check-In / Break / Check-Out */}
            <div className="mt-6 pt-5 border-t border-[#2B2B2B]">
              {matchedBarber ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-[12px] bg-[#171717] border border-[#383838]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#3D2719] border border-[#C47B4A]/50 flex items-center justify-center text-sm font-bold text-[#C47B4A]">
                        {matchedBarber.avatarInitials}
                      </div>
                      <div>
                        <p className="font-semibold text-[#F4EFE8]">{matchedBarber.name}</p>
                        <p className="text-xs text-[#A7A19A]">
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
                      leftIcon={<Coffee className="w-4 h-4 text-[#D9A441]" />}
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
                <p className="text-center text-xs text-[#A7A19A]">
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
              <p className="text-xs text-[#A7A19A] mt-0.5">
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
                  className="p-3.5 rounded-[12px] bg-[#171717] border border-[#2B2B2B] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#3D2719] border border-[#C47B4A]/40 flex items-center justify-center text-xs font-bold text-[#C47B4A] shrink-0">
                      {barber.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[#F4EFE8] truncate">
                        {barber.name}
                      </p>
                      <p className="text-xs text-[#A7A19A] truncate">
                        {branch?.name ?? barber.branchId}
                      </p>
                      <p className="text-[11px] text-[#A7A19A] tabular-nums mt-0.5">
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
