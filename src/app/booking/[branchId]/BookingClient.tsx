'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  LogOut,
  Phone,
  Scissors,
  User,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import { getAvailableTimeSlots } from '@/lib/bookingAvailability';
import type { BranchId } from '@/types/barberos';

type WizardStep = 1 | 2 | 3 | 4;

export function BookingClient() {
  const { locale, formatCurrency } = useLocale();
  const { isAuthenticated, logout } = useAuth();
  const { branches, services, barbers, appointments, addAppointment } = useBarberOS();
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const barberParam = searchParams.get('barber') ?? '';
  const isEs = locale === 'es';

  const initialBranchId = (params.branchId as BranchId) || branches[0]?.id || 'recreo';
  const [selectedBranchId, setSelectedBranchId] = useState<BranchId>(initialBranchId);
  const branchId = selectedBranchId;
  const branch = branches.find((b) => b.id === branchId) ?? branches[0];

  const [step, setStep] = useState<WizardStep>(1);
  const [formServiceId, setFormServiceId] = useState('');
  const [formBarberId, setFormBarberId] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formTime, setFormTime] = useState('');
  const [formCustomerName, setFormCustomerName] = useState('');
  const [formCustomerPhone, setFormCustomerPhone] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmation, setConfirmation] = useState<{
    id: string;
    customerName: string;
    serviceName: string;
    barberName: string;
    date: string;
    time: string;
    price: number;
  } | null>(null);

  useEffect(() => {
    setFormDate(new Date().toISOString().slice(0, 10));
  }, []);

  const branchServices = useMemo(() => services.filter((s) => s.active), [services]);
  const branchBarbers = useMemo(() => {
    const assigned = barbers.filter((b) => b.branchId === branchId);
    return assigned.length > 0 ? assigned : barbers;
  }, [barbers, branchId]);

  useEffect(() => {
    if (branchServices.length > 0 && !formServiceId) {
      setFormServiceId(branchServices[0].id);
    }
  }, [branchServices, formServiceId]);

  useEffect(() => {
    if (barberParam && branchBarbers.some((b) => b.id === barberParam)) {
      setFormBarberId(barberParam);
      return;
    }
    if (branchBarbers.length > 0 && !branchBarbers.some((b) => b.id === formBarberId)) {
      setFormBarberId(branchBarbers[0].id);
    }
  }, [branchBarbers, formBarberId, barberParam]);

  const selectedService = useMemo(
    () => branchServices.find((s) => s.id === formServiceId),
    [branchServices, formServiceId]
  );

  const selectedBarber = useMemo(
    () => branchBarbers.find((b) => b.id === formBarberId),
    [branchBarbers, formBarberId]
  );

  const availableTimes = useMemo(() => {
    if (!formBarberId || !formDate) return [];
    return getAvailableTimeSlots(appointments, {
      branchId,
      barberId: formBarberId,
      date: formDate,
      durationMin: selectedService?.durationMin ?? 30,
    });
  }, [appointments, branchId, formBarberId, formDate, selectedService]);

  useEffect(() => {
    if (availableTimes.length > 0 && !availableTimes.includes(formTime)) {
      setFormTime(availableTimes[0]);
    } else if (availableTimes.length === 0) {
      setFormTime('');
    }
  }, [availableTimes, formTime]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (
      !formCustomerName.trim() ||
      !formCustomerPhone.trim() ||
      !selectedBarber ||
      !selectedService ||
      !formDate ||
      !formTime
    ) {
      setFormError(
        isEs
          ? 'Completa tu nombre, teléfono y un horario disponible.'
          : 'Please enter your name, phone, and an available time slot.'
      );
      return;
    }

    setIsSubmitting(true);
    const created = addAppointment({
      branchId,
      date: formDate,
      time: formTime,
      customerId: '',
      customerName: formCustomerName.trim(),
      barberId: selectedBarber.id,
      barberName: selectedBarber.name,
      serviceId: selectedService.id,
      serviceName: isEs ? selectedService.name : selectedService.nameEn,
      durationMin: selectedService.durationMin,
      price: selectedService.price,
      status: 'confirmed',
      notes: formNotes.trim() || undefined,
    });

    setConfirmation({
      id: created.id,
      customerName: formCustomerName.trim(),
      serviceName: isEs ? selectedService.name : selectedService.nameEn,
      barberName: selectedBarber.name,
      date: formDate,
      time: formTime,
      price: selectedService.price,
    });
    setIsSubmitting(false);
  };

  if (!branch) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#111827] px-4">
        <Card>
          <CardContent className="p-8 text-center">
            <AlertTriangle className="w-8 h-8 text-[#DC2626] mx-auto mb-4" />
            <h2 className="text-lg font-bold text-[#111827] mb-2">
              {isEs ? 'Sucursal no encontrada' : 'Branch not found'}
            </h2>
            <Link href="/" className="text-[#507DE9] hover:text-[#233982]">
              {isEs ? 'Volver al inicio' : 'Back to home'}
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (confirmation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#111827] px-4 py-8">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8">
            <div className="w-16 h-16 rounded-full bg-[#ECFDF5] flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-[#16A34A]" />
            </div>
            <h2 className="text-xl font-bold text-[#111827] mb-2">
              {isEs ? '¡Cita confirmada!' : 'Appointment confirmed!'}
            </h2>
            <p className="text-[#475569] text-sm mb-6">
              {isEs
                ? 'Tu cita ha sido reservada con éxito.'
                : 'Your appointment has been booked successfully.'}
            </p>

            <div className="space-y-3 text-left mb-6 p-4 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="flex justify-between text-sm">
                <span className="text-[#475569]">{isEs ? 'Cliente' : 'Customer'}</span>
                <span className="text-[#111827] font-medium">{confirmation.customerName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#475569]">{isEs ? 'Sucursal' : 'Branch'}</span>
                <span className="text-[#111827] font-medium">{branch.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#475569]">{isEs ? 'Barbero' : 'Barber'}</span>
                <span className="text-[#111827] font-medium">{confirmation.barberName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#475569]">{isEs ? 'Servicio' : 'Service'}</span>
                <span className="text-[#111827] font-medium">{confirmation.serviceName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#475569]">{isEs ? 'Fecha y hora' : 'Date & time'}</span>
                <span className="text-[#111827] font-medium tabular-nums">
                  {confirmation.date} · {confirmation.time}
                </span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-[#E2E8F0]">
                <span className="text-[#475569]">{isEs ? 'Total' : 'Total'}</span>
                <span className="text-[#507DE9] font-bold tabular-nums">
                  {formatCurrency(confirmation.price)}
                </span>
              </div>
            </div>

            <Button
              className="w-full"
              onClick={() => {
                setConfirmation(null);
                setStep(1);
                setFormCustomerName('');
                setFormCustomerPhone('');
                setFormNotes('');
              }}
            >
              {isEs ? 'Reservar otra cita' : 'Book another appointment'}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const wizardSteps = [
    { id: 1 as const, es: '1. Servicio', en: '1. Service' },
    { id: 2 as const, es: '2. Barbero', en: '2. Barber' },
    { id: 3 as const, es: '3. Horario', en: '3. Date & Time' },
    { id: 4 as const, es: '4. Confirmar', en: '4. Confirm' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] py-6 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Customer Header (no admin links) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-[10px] bg-[#0B0F19] shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://barber-shop.com.mx/wp-content/uploads/2023/11/cropped-LOGO_Mesa-de-trabajo-1-1.png.webp"
                alt="Barber Shop"
                className="h-7 w-auto object-contain brightness-0 invert"
              />
            </div>
            <div>
              <h1 className="font-headline text-2xl font-bold leading-tight">
                {isEs ? 'Reserva tu cita en línea' : 'Book your appointment online'}
              </h1>
              <p className="text-xs text-[#475569]">
                {branch.address} · {branch.openHours}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            {isAuthenticated ? (
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<LogOut className="w-3.5 h-3.5" />}
                onClick={() => {
                  logout();
                  router.push('/login');
                }}
              >
                {isEs ? 'Salir' : 'Logout'}
              </Button>
            ) : (
              <Link href="/login">
                <Button size="sm" variant="secondary">
                  {isEs ? 'Iniciar sesión' : 'Sign in'}
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Branch Selector (all 9 sedes) */}
        <Card padding="md">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <Select
                label={isEs ? 'Elige tu sucursal (Sede)' : 'Choose your branch'}
                value={selectedBranchId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedBranchId(nextId);
                  router.replace(`/booking/${nextId}`);
                }}
                options={branches.map((b) => ({
                  value: b.id,
                  label: `${b.name} — ${b.openHours}`,
                }))}
              />
            </div>
            <Badge variant="primary" className="self-start sm:self-center shrink-0 inline-flex items-center gap-1">
              <Building2 className="w-3 h-3" />
              {branch.name}
            </Badge>
            {barberParam && selectedBarber && (
              <Badge variant="success" className="self-start sm:self-center shrink-0 inline-flex items-center gap-1">
                <Scissors className="w-3 h-3" />
                {selectedBarber.name}
              </Badge>
            )}
          </div>
        </Card>

        {/* 4-Step Wizard Indicator */}
        <div className="grid grid-cols-4 gap-2">
          {wizardSteps.map((ws) => {
            const active = step === ws.id;
            const done = step > ws.id;
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => setStep(ws.id)}
                className={[
                  'px-2 py-2.5 rounded-[10px] text-xs font-semibold border transition-colors text-center cursor-pointer',
                  active
                    ? 'bg-[#507DE9] text-white border-[#507DE9]'
                    : done
                    ? 'bg-[#ECFDF5] text-[#16A34A] border-[#16A34A]/40'
                    : 'bg-[#FFFFFF] text-[#475569] border-[#E2E8F0]',
                ].join(' ')}
              >
                {isEs ? ws.es : ws.en}
              </button>
            );
          })}
        </div>

        <Card padding="lg">
          <CardHeader className="mb-4">
            <CardTitle>
              {step === 1 && (isEs ? 'Elige tu servicio' : 'Choose your service')}
              {step === 2 && (isEs ? 'Elige tu barbero' : 'Choose your barber')}
              {step === 3 && (isEs ? 'Selecciona fecha y horario disponible' : 'Select date & available time')}
              {step === 4 && (isEs ? 'Tus datos de contacto' : 'Your contact details')}
            </CardTitle>
            <CardDescription>
              {selectedService && (
                <span className="tabular-nums">
                  {isEs ? selectedService.name : selectedService.nameEn} · {selectedService.durationMin} min ·{' '}
                  {formatCurrency(selectedService.price)}
                </span>
              )}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {branchServices.map((svc) => {
                  const selected = svc.id === formServiceId;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => setFormServiceId(svc.id)}
                      className={[
                        'p-4 rounded-[12px] border text-left transition-all cursor-pointer',
                        selected
                          ? 'bg-[#EEF2FF]/50 border-[#507DE9]'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#507DE9]/60',
                      ].join(' ')}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-sm text-[#111827] flex items-center gap-1.5">
                          <Scissors className="w-3.5 h-3.5 text-[#507DE9]" />
                          {isEs ? svc.name : svc.nameEn}
                        </span>
                        <span className="text-sm font-bold text-[#507DE9] tabular-nums whitespace-nowrap shrink-0">
                          {formatCurrency(svc.price)}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] mt-1 tabular-nums">
                        {svc.durationMin} min
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {step === 2 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {branchBarbers.map((barber) => {
                  const selected = barber.id === formBarberId;
                  return (
                    <button
                      key={barber.id}
                      type="button"
                      onClick={() => setFormBarberId(barber.id)}
                      className={[
                        'p-4 rounded-[12px] border text-left flex items-center gap-3 transition-all cursor-pointer',
                        selected
                          ? 'bg-[#EEF2FF]/50 border-[#507DE9]'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#507DE9]/60',
                      ].join(' ')}
                    >
                      <div className="w-10 h-10 rounded-full bg-[#507DE9]/20 border border-[#507DE9] text-[#507DE9] font-bold text-xs flex items-center justify-center shrink-0">
                        {barber.avatarInitials}
                      </div>
                      <div>
                        <p className="font-medium text-sm text-[#111827]">{barber.name}</p>
                        <p className="text-xs text-[#475569]">
                          {isEs ? barber.specialty : barber.specialtyEn}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <Input
                  type="date"
                  label={isEs ? 'Fecha' : 'Date'}
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  leftIcon={<Calendar className="w-4 h-4" />}
                />
                <div className="space-y-2">
                  <span className="text-xs font-medium text-[#475569] block">
                    {isEs
                      ? `Horarios disponibles para ${selectedBarber?.name ?? ''} (${selectedService?.durationMin ?? 30} min)`
                      : `Available slots for ${selectedBarber?.name ?? ''} (${selectedService?.durationMin ?? 30} min)`}
                  </span>
                  {availableTimes.length === 0 ? (
                    <p className="text-xs text-[#DC2626]">
                      {isEs
                        ? 'No hay horarios libres ese día para este barbero. Prueba otra fecha o barbero.'
                        : 'No free slots on this date for this barber. Try another date or barber.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {availableTimes.map((slot) => {
                        const active = formTime === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setFormTime(slot)}
                            className={[
                              'py-2 px-3 rounded-[8px] text-xs font-semibold tabular-nums border transition-colors cursor-pointer inline-flex items-center justify-center gap-1',
                              active
                                ? 'bg-[#507DE9] text-white border-[#507DE9]'
                                : 'bg-[#F8FAFC] text-[#111827] border-[#E2E8F0] hover:border-[#507DE9]/60',
                            ].join(' ')}
                          >
                            <Clock className="w-3 h-3" />
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 4 && (
              <form id="booking-confirm-form" onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label={isEs ? 'Nombre completo *' : 'Full name *'}
                  value={formCustomerName}
                  onChange={(e) => setFormCustomerName(e.target.value)}
                  leftIcon={<User className="w-4 h-4" />}
                  placeholder={isEs ? 'Ej. Fernando Reyes' : 'e.g. John Doe'}
                  required
                />
                <Input
                  type="tel"
                  label={isEs ? 'Teléfono / WhatsApp *' : 'Phone / WhatsApp *'}
                  value={formCustomerPhone}
                  onChange={(e) => setFormCustomerPhone(e.target.value)}
                  leftIcon={<Phone className="w-4 h-4" />}
                  placeholder="+52 55 0000 0000"
                  required
                />
                <Input
                  label={isEs ? 'Notas (opcional)' : 'Notes (optional)'}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder={isEs ? 'Ej. Fade bajo con navaja' : 'e.g. Low skin fade'}
                />
                {formError && (
                  <p role="alert" className="text-xs text-[#DC2626]">
                    {formError}
                  </p>
                )}
              </form>
            )}

            {/* Wizard Navigation Footer */}
            <div className="flex items-center justify-between pt-6 mt-6 border-t border-[#E2E8F0]">
              <Button
                type="button"
                variant="secondary"
                disabled={step === 1}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as WizardStep) : s))}
              >
                {isEs ? 'Anterior' : 'Back'}
              </Button>

              {step < 4 ? (
                <Button
                  type="button"
                  disabled={step === 3 && !formTime}
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                  onClick={() => setStep((s) => (s < 4 ? ((s + 1) as WizardStep) : s))}
                >
                  {isEs ? 'Siguiente' : 'Next'}
                </Button>
              ) : (
                <Button
                  type="submit"
                  form="booking-confirm-form"
                  disabled={isSubmitting || !formTime}
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                >
                  {isEs ? 'Confirmar cita' : 'Confirm booking'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
