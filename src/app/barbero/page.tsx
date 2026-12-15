'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Coffee,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  Play,
  QrCode,
  Scissors,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import { haversineMeters } from '@/lib/geo';
import { getBranchQrToken } from '@/lib/qrToken';
import { Badge, Button, Card, Input } from '@/components/ui';
import type { BarberStatus } from '@/types/barberos';

function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-device';
  const key = 'barbershop:device_id';
  let id = window.localStorage.getItem(key);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(key, id);
  }
  return id;
}

const BARBER_ACCOUNTS: Array<{
  barberId: string;
  email: string;
  pin: string;
}> = [
  { barberId: 'barber-mateo', email: 'mateo@barberos.example', pin: '1234' },
  { barberId: 'barber-carlos', email: 'carlos@barberos.example', pin: '2345' },
  { barberId: 'barber-diego', email: 'diego@barberos.example', pin: '3456' },
  { barberId: 'barber-alejandro', email: 'alejandro@barberos.example', pin: '4567' },
];

export default function BarberoPortalPage() {
  const { locale, setLocale, formatCurrency } = useLocale();
  const isEs = locale === 'es';

  const {
    barbers,
    branches,
    activeBranchId,
    setActiveBranchId,
    activeBranch,
    appointments,
    attendance,
    toggleBarberAttendance,
    updateBarberStatus,
    updateAppointmentStatus,
  } = useBarberOS();

  // Step 1: Real Barber Login Session
  const [loggedBarberId, setLoggedBarberId] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState('mateo@barberos.example');
  const [loginPassword, setLoginPassword] = useState('1234');
  const [loginError, setLoginError] = useState('');

  // Step 2: Check-in verification inside session (PIN or QR + GPS)
  const [verifyMethod, setVerifyMethod] = useState<'pin' | 'qr'>('pin');
  const [checkPin, setCheckPin] = useState('');
  const [qrScanned, setQrScanned] = useState(false);
  const [qrTokenInput, setQrTokenInput] = useState('');
  const [deviceBlockedMsg, setDeviceBlockedMsg] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Geolocation anti-cheat state
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'verified' | 'outside' | 'error'>('idle');
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [distanceM, setDistanceM] = useState<number | null>(null);
  const [gpsErrorMsg, setGpsErrorMsg] = useState('');
  const [feedback, setFeedback] = useState('');
  const [nowTime, setNowTime] = useState('--:--:--');

  useEffect(() => {
    const tick = () => {
      setNowTime(
        new Date().toLocaleTimeString(isEs ? 'es-MX' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [isEs]);

  useEffect(() => {
    if (!cameraActive) return;
    let stream: MediaStream | null = null;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(() => setCameraActive(false));
    }
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [cameraActive]);

  const evaluateCoordinates = (lat: number, lng: number, accuracy: number) => {
    const dist = haversineMeters(lat, lng, activeBranch.lat, activeBranch.lng);
    setCoords({ lat, lng, accuracy });
    setDistanceM(dist);
    setGpsErrorMsg('');
    setGpsStatus(dist <= activeBranch.geofenceRadiusM ? 'verified' : 'outside');
  };

  const requestRealGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('error');
      setGpsErrorMsg(
        isEs
          ? 'Tu navegador no soporta geolocalización.'
          : 'Your browser does not support geolocation.'
      );
      return;
    }
    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        evaluateCoordinates(
          pos.coords.latitude,
          pos.coords.longitude,
          Math.round(pos.coords.accuracy)
        ),
      () => {
        setGpsStatus('error');
        setGpsErrorMsg(
          isEs
            ? 'Permiso de ubicación denegado o GPS no disponible.'
            : 'Location permission denied or GPS unavailable.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const simulateInsideBranch = () => {
    evaluateCoordinates(activeBranch.lat + 0.00012, activeBranch.lng + 0.00008, 12);
  };

  const simulateOutsideBranch = () => {
    evaluateCoordinates(activeBranch.lat + 0.0065, activeBranch.lng + 0.0045, 18);
  };

  useEffect(() => {
    if (coords) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      evaluateCoordinates(coords.lat, coords.lng, coords.accuracy);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBranchId]);

  const activeBarber = useMemo(
    () => barbers.find((b) => b.id === loggedBarberId) ?? null,
    [barbers, loggedBarberId]
  );

  const activeAccount = useMemo(
    () => BARBER_ACCOUNTS.find((a) => a.barberId === loggedBarberId) ?? null,
    [loggedBarberId]
  );

  const barberAppointments = useMemo(() => {
    if (!activeBarber) return [];
    return appointments.filter((a) => a.barberId === activeBarber.id);
  }, [appointments, activeBarber]);

  const barberAttendance = useMemo(() => {
    if (!activeBarber) return null;
    return attendance.find((a) => a.barberId === activeBarber.id) ?? null;
  }, [attendance, activeBarber]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const account = BARBER_ACCOUNTS.find(
      (a) =>
        a.email.toLowerCase() === loginEmail.trim().toLowerCase() &&
        a.pin === loginPassword.trim()
    );
    if (!account) {
      setLoginError(
        isEs
          ? 'Credenciales inválidas. Usa los accesos demo de abajo.'
          : 'Invalid credentials. Use the demo accounts below.'
      );
      return;
    }
    setLoggedBarberId(account.barberId);
    setLoginError('');
    setCheckPin('');
    setQrScanned(false);
    setFeedback('');
    if (gpsStatus === 'idle') {
      requestRealGps();
    }
  };

  const isFactorVerified = useMemo(() => {
    if (!activeAccount) return false;
    if (verifyMethod === 'pin') return checkPin.trim() === activeAccount.pin;
    return qrScanned;
  }, [activeAccount, verifyMethod, checkPin, qrScanned]);

  const canClockAction = gpsStatus === 'verified' && isFactorVerified;

  const handleAttendanceAction = async (action: 'in' | 'out' | 'break') => {
    if (!activeBarber) return;
    if (gpsStatus !== 'verified' || !coords) {
      setFeedback(
        isEs
          ? 'Bloqueado: estás fuera del perímetro GPS de la sucursal.'
          : 'Blocked: you are outside the branch GPS geofence.'
      );
      return;
    }
    if (!isFactorVerified) {
      setFeedback(
        isEs
          ? 'Ingresa tu PIN personal o escanea el QR de la sucursal para confirmar.'
          : 'Enter your personal PIN or scan the branch QR code to confirm.'
      );
      return;
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const deviceOwnerKey = 'barbershop:device_owner_today';
    const deviceId = getOrCreateDeviceId();

    if (typeof window !== 'undefined') {
      try {
        const rawOwner = window.localStorage.getItem(deviceOwnerKey);
        if (rawOwner) {
          const parsed = JSON.parse(rawOwner) as {
            date: string;
            barberId: string;
            barberName: string;
          };
          if (parsed.date === todayIso && parsed.barberId !== activeBarber.id) {
            const msg = isEs
              ? `Bloqueo anti-trampa: este teléfono ya registró hoy la asistencia de ${parsed.barberName}. Cada barbero debe usar su propio dispositivo.`
              : `Anti-cheat block: this device already recorded attendance for ${parsed.barberName} today. Each barber must use their own phone.`;
            setDeviceBlockedMsg(msg);
            setFeedback(msg);
            return;
          }
        }
      } catch {
        // Ignore malformed localStorage
      }
    }

    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barberId: activeBarber.id,
          branchId: activeBranchId,
          action,
          method: verifyMethod,
          pin: verifyMethod === 'pin' ? checkPin : undefined,
          qrToken: verifyMethod === 'qr' ? qrTokenInput : undefined,
          deviceId,
          lat: coords.lat,
          lng: coords.lng,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        const msg =
          err.error ??
            (isEs
              ? 'Asistencia rechazada por validación GPS/dispositivo del servidor.'
              : 'Attendance rejected by server GPS/device check.');
        setDeviceBlockedMsg(res.status === 403 ? msg : '');
        setFeedback(msg);
        return;
      }
    } catch {
      // Offline fallback continues below
    }

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        deviceOwnerKey,
        JSON.stringify({
          date: todayIso,
          barberId: activeBarber.id,
          barberName: activeBarber.name,
        })
      );
    }
    setDeviceBlockedMsg('');

    if (action === 'in') {
      toggleBarberAttendance(activeBarber.id);
      updateBarberStatus(activeBarber.id, 'available');
    } else if (action === 'break') {
      updateBarberStatus(activeBarber.id, 'break');
    } else {
      toggleBarberAttendance(activeBarber.id);
      updateBarberStatus(activeBarber.id, 'off');
    }
    const label =
      action === 'in'
        ? isEs
          ? 'Entrada registrada'
          : 'Clock-in recorded'
        : action === 'break'
        ? isEs
          ? 'Descanso iniciado'
          : 'Break started'
        : isEs
        ? 'Salida registrada'
        : 'Clock-out recorded';
    setFeedback(`${label} (${nowTime} · GPS ${distanceM ?? 0} m · ${verifyMethod.toUpperCase()})`);
    setCheckPin('');
    setQrScanned(false);
  };

  const statusBadge = (status: BarberStatus) => {
    if (status === 'available') return { variant: 'success' as const, label: isEs ? 'En turno' : 'On shift' };
    if (status === 'busy') return { variant: 'primary' as const, label: isEs ? 'En servicio' : 'Busy' };
    if (status === 'break') return { variant: 'warning' as const, label: isEs ? 'Descanso' : 'Break' };
    return { variant: 'neutral' as const, label: isEs ? 'Fuera de turno' : 'Off duty' };
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] flex flex-col">
      {/* Standalone Mobile-First Barber Header */}
      <header className="h-[68px] bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-[10px] bg-[#507DE9] text-white flex items-center justify-center">
            <Scissors className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-sm font-bold leading-tight">Barber Shop · Barbero</p>
            <p className="text-[11px] text-[#475569] tabular-nums">{nowTime}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label={isEs ? 'Sucursal' : 'Branch'}
            value={activeBranchId}
            onChange={(e) => setActiveBranchId(e.target.value)}
            className="h-9 rounded-[10px] bg-[#FFFFFF] border border-[#E2E8F0] px-3 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#507DE9]"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setLocale(isEs ? 'en' : 'es')}
            className="h-9 px-2.5 rounded-[10px] bg-[#FFFFFF] border border-[#E2E8F0] text-xs font-semibold text-[#507DE9] cursor-pointer"
          >
            {locale.toUpperCase()}
          </button>

          {activeBarber && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setLoggedBarberId(null);
                setFeedback('');
                setCameraActive(false);
              }}
            >
              {isEs ? 'Salir' : 'Logout'}
            </Button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 space-y-6">
        {!activeBarber ? (
          /* STEP 1: BARBER LOGIN */
          <Card padding="lg" className="max-w-md mx-auto space-y-5 mt-4">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-[12px] bg-[#EEF2FF] text-[#507DE9] flex items-center justify-center mx-auto mb-2">
                <UserCheck className="w-6 h-6" />
              </div>
              <h1 className="font-headline text-xl font-bold">
                {isEs ? 'Iniciar sesión · Barbero' : 'Barber Sign In'}
              </h1>
              <p className="text-xs text-[#475569]">
                {isEs
                  ? 'Accede a tu cuenta personal para marcar asistencia con GPS, ver tus citas y comisiones.'
                  : 'Sign in to your personal account to clock in with GPS, view appointments, and track commissions.'}
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <Input
                type="email"
                label={isEs ? 'Correo del barbero' : 'Barber email'}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
              <Input
                type="password"
                label={isEs ? 'Contraseña / PIN personal' : 'Password / Personal PIN'}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                leftIcon={<KeyRound className="w-4 h-4" />}
                required
              />

              {loginError && (
                <p role="alert" className="text-xs text-[#DC2626]">
                  {loginError}
                </p>
              )}

              <Button type="submit" className="w-full" size="lg">
                {isEs ? 'Entrar a mi portal' : 'Sign in to my portal'}
              </Button>
            </form>

            <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
              <p className="text-[11px] text-[#475569] text-center">
                {isEs ? 'Accesos rápidos de prueba:' : 'Quick demo accounts:'}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {BARBER_ACCOUNTS.map((acc) => {
                  const b = barbers.find((x) => x.id === acc.barberId);
                  return (
                    <button
                      key={acc.barberId}
                      type="button"
                      onClick={() => {
                        setLoginEmail(acc.email);
                        setLoginPassword(acc.pin);
                        setLoginError('');
                      }}
                      className="text-[11px] px-2.5 py-1.5 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] hover:text-[#111827] hover:border-[#507DE9]/60 cursor-pointer"
                    >
                      {b?.name.split(' ')[0]} ({acc.pin})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-center pt-1">
              <Link href="/" className="text-xs text-[#475569] hover:text-[#507DE9]">
                {isEs ? '← Ir al panel de administración' : '← Go to admin panel'}
              </Link>
            </div>
          </Card>
        ) : (
          /* STEP 2: LOGGED-IN BARBER PORTAL (GPS + PIN/QR + APPOINTMENTS + COMMISSIONS) */
          <>
            {/* Barber Profile Header */}
            <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#507DE9]/20 border border-[#507DE9] text-[#507DE9] font-bold flex items-center justify-center">
                  {activeBarber.avatarInitials}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="font-headline text-lg font-bold">{activeBarber.name}</h1>
                    <Badge variant={statusBadge(activeBarber.status).variant} dot>
                      {statusBadge(activeBarber.status).label}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#475569]">
                    {isEs ? activeBarber.role : activeBarber.roleEn} ·{' '}
                    {barberAttendance?.checkIn
                      ? `${isEs ? 'Entrada hoy' : 'In today'}: ${barberAttendance.checkIn}`
                      : isEs
                      ? 'Sin entrada registrada hoy'
                      : 'Not clocked in today'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 tabular-nums">
                <div className="text-right">
                  <p className="text-[11px] text-[#475569]">
                    {isEs ? 'Comisión hoy' : 'Commission today'}
                  </p>
                  <p className="font-headline text-lg font-bold text-[#507DE9]">
                    {formatCurrency(Math.round(activeBarber.revenueToday * activeBarber.commissionRate))}
                  </p>
                </div>
              </div>
            </Card>

            {/* GPS Anti-Cheat Geofence Card */}
            <Card
              padding="md"
              className={
                gpsStatus === 'verified'
                  ? 'border-[#16A34A]/60 bg-[#ECFDF5]/30'
                  : gpsStatus === 'outside' || gpsStatus === 'error'
                  ? 'border-[#DC2626]/60 bg-[#FEF2F2]/30'
                  : 'border-[#E2E8F0]'
              }
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div
                    className={[
                      'w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0',
                      gpsStatus === 'verified'
                        ? 'bg-[#16A34A]/20 text-[#16A34A]'
                        : gpsStatus === 'outside' || gpsStatus === 'error'
                        ? 'bg-[#DC2626]/20 text-[#DC2626]'
                        : 'bg-[#F1F5F9] text-[#507DE9]',
                    ].join(' ')}
                  >
                    {gpsStatus === 'verified' ? (
                      <ShieldCheck className="w-5 h-5" />
                    ) : gpsStatus === 'outside' || gpsStatus === 'error' ? (
                      <ShieldAlert className="w-5 h-5" />
                    ) : (
                      <MapPin className="w-5 h-5" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-title text-sm font-semibold">
                        {isEs ? '1. Verificación GPS Anti-Trampa' : '1. Anti-Cheat GPS Verification'}
                      </h2>
                      {gpsStatus === 'verified' && (
                        <Badge variant="success" dot>
                          {isEs ? `En sucursal (${distanceM} m)` : `On site (${distanceM} m)`}
                        </Badge>
                      )}
                      {gpsStatus === 'outside' && (
                        <Badge variant="danger" dot>
                          {isEs
                            ? `Fuera de rango (${distanceM} m > ${activeBranch.geofenceRadiusM} m)`
                            : `Out of range (${distanceM} m > ${activeBranch.geofenceRadiusM} m)`}
                        </Badge>
                      )}
                      {gpsStatus === 'locating' && (
                        <Badge variant="warning" dot>
                          {isEs ? 'Obteniendo GPS...' : 'Locating GPS...'}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#475569]">
                      {gpsStatus === 'error'
                        ? gpsErrorMsg
                        : coords
                        ? `${activeBranch.name} · Radio máx: ${activeBranch.geofenceRadiusM} m · GPS: ${coords.lat.toFixed(
                            4
                          )}, ${coords.lng.toFixed(4)} (±${coords.accuracy} m)`
                        : isEs
                        ? `Debes estar dentro de ${activeBranch.geofenceRadiusM} m de ${activeBranch.name}.`
                        : `You must be within ${activeBranch.geofenceRadiusM} m of ${activeBranch.name}.`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button size="sm" variant="secondary" leftIcon={<Navigation className="w-3.5 h-3.5" />} onClick={requestRealGps}>
                    {isEs ? 'Mi GPS' : 'Real GPS'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={simulateInsideBranch}>
                    {isEs ? 'Sim. local' : 'Sim on-site'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={simulateOutsideBranch}>
                    {isEs ? 'Sim. lejos' : 'Sim far'}
                  </Button>
                </div>
              </div>
            </Card>

            {/* Second Factor (PIN or QR) + Clock In/Out Actions */}
            <Card padding="lg" className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-title text-base font-semibold">
                    {isEs ? '2. Confirmar Asistencia (PIN o QR de Sucursal)' : '2. Confirm Attendance (PIN or Branch QR)'}
                  </h2>
                  <p className="text-xs text-[#475569]">
                    {isEs
                      ? 'Para evitar suplantación, confirma con tu PIN o escanea el QR de recepción.'
                      : 'To prevent buddy-punching, confirm with your PIN or scan the front-desk QR.'}
                  </p>
                </div>

                <div className="inline-flex rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-1 self-start">
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyMethod('pin');
                      setCameraActive(false);
                    }}
                    className={[
                      'px-3 py-1.5 rounded-[8px] text-xs font-medium cursor-pointer',
                      verifyMethod === 'pin' ? 'bg-[#507DE9] text-white' : 'text-[#475569]',
                    ].join(' ')}
                  >
                    PIN
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifyMethod('qr')}
                    className={[
                      'px-3 py-1.5 rounded-[8px] text-xs font-medium inline-flex items-center gap-1 cursor-pointer',
                      verifyMethod === 'qr' ? 'bg-[#507DE9] text-white' : 'text-[#475569]',
                    ].join(' ')}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    QR
                  </button>
                </div>
              </div>

              {verifyMethod === 'pin' ? (
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="flex-1">
                    <Input
                      type="password"
                      maxLength={4}
                      label={isEs ? `PIN de confirmación (${activeAccount?.pin})` : `Confirmation PIN (${activeAccount?.pin})`}
                      placeholder="••••"
                      value={checkPin}
                      onChange={(e) => setCheckPin(e.target.value)}
                    />
                  </div>
                  {isFactorVerified && (
                    <Badge variant="success" dot>
                      {isEs ? 'PIN verificado' : 'PIN verified'}
                    </Badge>
                  )}
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="w-24 h-24 rounded-[10px] bg-[#FFFFFF] border border-dashed border-[#507DE9]/60 flex items-center justify-center overflow-hidden shrink-0">
                    {cameraActive ? (
                      <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    ) : (
                      <QrCode className="w-10 h-10 text-[#507DE9]" />
                    )}
                  </div>
                  <div className="space-y-2 flex-1">
                    <p className="text-xs text-[#475569]">
                      {qrScanned
                        ? isEs
                          ? `QR de ${activeBranch.name} validado correctamente.`
                          : `${activeBranch.name} QR validated.`
                        : isEs
                        ? `Escanea el código QR físico de ${activeBranch.name}.`
                        : `Scan the physical QR code at ${activeBranch.name}.`}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="secondary" leftIcon={<Camera className="w-3.5 h-3.5" />} onClick={() => setCameraActive((v) => !v)}>
                        {cameraActive ? (isEs ? 'Cerrar cámara' : 'Close camera') : isEs ? 'Abrir cámara' : 'Open camera'}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setQrTokenInput(getBranchQrToken(activeBranchId));
                          setQrScanned(true);
                          setCameraActive(false);
                        }}
                      >
                        {isEs ? 'Simular escaneo QR' : 'Simulate QR scan'}
                      </Button>
                    </div>
                    <Input
                      label={isEs ? 'Código QR rotativo (del Kiosco)' : 'Rotating QR token (from Kiosk)'}
                      placeholder="BS-RECREO-XXXXXX"
                      value={qrTokenInput}
                      onChange={(e) => {
                        setQrTokenInput(e.target.value);
                        setQrScanned(e.target.value.trim().length >= 8);
                      }}
                    />
                  </div>
                </div>
              )}

              {gpsStatus !== 'verified' && (
                <div
                  role="alert"
                  className="rounded-[10px] bg-[#FEF2F2] border border-[#DC2626]/50 px-4 py-3 flex items-start gap-2.5 text-xs text-[#111827]"
                >
                  <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#DC2626]">
                      {gpsStatus === 'outside'
                        ? isEs
                          ? `No te encuentras en el local (${distanceM} m de ${activeBranch.name})`
                          : `You are not at the shop (${distanceM} m from ${activeBranch.name})`
                        : isEs
                        ? 'Ubicación GPS requerida'
                        : 'GPS location required'}
                    </p>
                    <p className="text-[#475569]">
                      {isEs
                        ? `Debes estar dentro de ${activeBranch.geofenceRadiusM} m de la barbería para poder validar tu entrada o salida.`
                        : `You must be within ${activeBranch.geofenceRadiusM} m of the barbershop to clock in or out.`}
                    </p>
                  </div>
                </div>
              )}

              {deviceBlockedMsg && (
                <div
                  role="alert"
                  className="rounded-[10px] bg-[#FEF2F2] border border-[#DC2626]/50 px-4 py-3 flex items-center gap-2 text-xs text-[#DC2626] font-medium"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{deviceBlockedMsg}</span>
                </div>
              )}

              {feedback && (
                <div
                  role="status"
                  className="rounded-[10px] bg-[#ECFDF5] border border-[#16A34A]/40 px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#111827]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <span>{feedback}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Button
                  size="lg"
                  variant="primary"
                  disabled={!canClockAction}
                  leftIcon={<LogIn className="w-4 h-4" />}
                  onClick={() => handleAttendanceAction('in')}
                >
                  {isEs ? 'Marcar Entrada' : 'Clock In'}
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  disabled={!canClockAction}
                  leftIcon={<Coffee className="w-4 h-4" />}
                  onClick={() => handleAttendanceAction('break')}
                >
                  {isEs ? 'Descanso' : 'Break'}
                </Button>
                <Button
                  size="lg"
                  variant="danger"
                  disabled={!canClockAction}
                  leftIcon={<LogOut className="w-4 h-4" />}
                  onClick={() => handleAttendanceAction('out')}
                >
                  {isEs ? 'Marcar Salida' : 'Clock Out'}
                </Button>
              </div>
            </Card>

            {/* Barber's Appointments Today */}
            <Card padding="lg" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-base font-semibold flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#507DE9]" />
                  {isEs ? 'Mis citas de hoy' : 'My appointments today'}
                </h2>
                <Badge variant="neutral" className="tabular-nums">
                  {barberAppointments.length}
                </Badge>
              </div>

              {barberAppointments.length === 0 ? (
                <p className="text-sm text-[#475569]">
                  {isEs ? 'No tienes citas asignadas hoy.' : 'No appointments assigned today.'}
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {barberAppointments.map((apt) => (
                    <div key={apt.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-[#507DE9] bg-[#EEF2FF] px-2.5 py-1 rounded-[6px]">
                          <Clock className="w-3 h-3" />
                          {apt.time}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-[#111827]">{apt.customerName}</p>
                          <p className="text-xs text-[#475569]">
                            {apt.serviceName} · {formatCurrency(apt.price)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {(apt.status === 'pending' || apt.status === 'confirmed') && (
                          <Button
                            size="sm"
                            variant="secondary"
                            leftIcon={<Play className="w-3 h-3 text-[#507DE9]" />}
                            onClick={() => updateAppointmentStatus(apt.id, 'in_progress')}
                          >
                            {isEs ? 'Iniciar' : 'Start'}
                          </Button>
                        )}
                        {apt.status === 'in_progress' && (
                          <Button
                            size="sm"
                            variant="primary"
                            leftIcon={<CheckCircle2 className="w-3 h-3" />}
                            onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                          >
                            {isEs ? 'Completar' : 'Complete'}
                          </Button>
                        )}
                        {apt.status === 'completed' && (
                          <Badge variant="success" dot>
                            {isEs ? 'Completada' : 'Completed'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
