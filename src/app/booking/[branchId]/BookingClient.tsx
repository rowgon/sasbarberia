'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { Phone, User, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui';
import { useBarberOS } from '@/context/BarberOSContext';
import { useLocale } from '@/i18n/LocaleContext';
import type { BranchId } from '@/types/barberos';

export function BookingClient() {
  const { locale, formatCurrency } = useLocale();
  const { branches, services, barbers, appointments, addAppointment } =
    useBarberOS();
  const router = useRouter();
  const params = useParams();
  const isEs = locale === 'es';

  const branchId = params.branchId as BranchId;
  const branch = branches.find((b) => b.id === branchId);

  const [formCustomerName, setFormCustomerName] = useState('');
  const [formCustomerPhone, setFormCustomerPhone] = useState('');
  const [formBarberId, setFormBarberId] = useState('');
  const [formServiceId, setFormServiceId] = useState('');
  const [formDate, setFormDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [formTime, setFormTime] = useState('10:00');
  const [formNotes, setFormNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    id: string;
    customerName: string;
    serviceName: string;
    barberName: string;
    date: string;
    time: string;
    price: number;
  } | null>(null);

  const branchServices = useMemo(
    () => services.filter((s) => s.active),
    [services]
  );

  const branchBarbers = useMemo(
    () => barbers.filter((b) => b.branchId === branchId),
    [barbers, branchId]
  );

  const branchAppointments = useMemo(
    () =>
      appointments.filter(
        (a) => a.branchId === branchId && a.date === formDate
      ),
    [appointments, branchId, formDate]
  );

  const availableTimes = useMemo(() => {
    const taken = new Set(branchAppointments.map((a) => a.time));
    const times: string[] = [];
    for (let h = 9; h <= 20; h++) {
      for (const m of ['00', '30']) {
        const time = `${h.toString().padStart(2, '0')}:${m}`;
        if (!taken.has(time)) times.push(time);
      }
    }
    return times;
  }, [branchAppointments]);

  const selectedService = useMemo(
    () => branchServices.find((s) => s.id === formServiceId),
    [branchServices, formServiceId]
  );

  // Initialize defaults on mount
  useEffect(() => {
    if (branchBarbers.length > 0 && !formBarberId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormBarberId(branchBarbers[0].id);
    }
  }, [branchBarbers, formBarberId]);

  useEffect(() => {
    if (branchServices.length > 0 && !formServiceId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormServiceId(branchServices[0].id);
    }
  }, [branchServices, formServiceId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formCustomerName ||
      !formCustomerPhone ||
      !formBarberId ||
      !formServiceId ||
      !formDate ||
      !formTime
    ) {
      return;
    }
    setIsSubmitting(true);

    const service = branchServices.find((s) => s.id === formServiceId);
    const barber = branchBarbers.find((b) => b.id === formBarberId);
    if (!service || !barber) {
      setIsSubmitting(false);
      return;
    }

    const created = addAppointment({
      branchId,
      date: formDate,
      time: formTime,
      customerId: '',
      customerName: formCustomerName,
      barberId: barber.id,
      barberName: barber.name,
      serviceId: service.id,
      serviceName: isEs ? service.name : service.nameEn,
      durationMin: service.durationMin,
      price: service.price,
      status: 'confirmed',
    });

    setConfirmation({
      id: created.id,
      customerName: formCustomerName,
      serviceName: isEs ? service.name : service.nameEn,
      barberName: barber.name,
      date: formDate,
      time: formTime,
      price: service.price,
    });
    setIsSubmitting(false);

    setFormCustomerName('');
    setFormCustomerPhone('');
    setFormNotes('');
  };

  if (!branch) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#171717] text-[#F4EFE8]">
        <Card>
          <CardContent className="p-8 text-center">
            <AlertTriangle className="w-8 h-8 text-[#D65F5F] mx-auto mb-4" />
            <h2 className="text-lg font-bold text-[#F4EFE8] mb-2">
              {isEs ? 'Sucursal no encontrada' : 'Branch not found'}
            </h2>
            <Link href="/" className="text-[#C47B4A] hover:text-[#D48B5A]">
              {isEs ? 'Volver al inicio' : 'Back to home'}
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (confirmation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#171717] text-[#F4EFE8] px-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8">
            <div className="w-16 h-16 rounded-full bg-[#1D3329] flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-[#4E9B78]" />
            </div>
            <h2 className="text-xl font-bold text-[#F4EFE8] mb-2">
              {isEs ? '¡Cita confirmada!' : 'Appointment confirmed!'}
            </h2>
            <p className="text-[#A7A19A] mb-6">
              {isEs
                ? 'Tu cita ha sido reservada con éxito.'
                : 'Your appointment has been booked successfully.'}
            </p>

            <div className="space-y-3 text-left mb-6">
              <div className="flex justify-between">
                <span className="text-[#A7A19A] text-sm">{isEs ? 'Cliente' : 'Customer'}</span>
                <span className="text-[#F4EFE8] font-medium">{confirmation.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A7A19A] text-sm">{isEs ? 'Sucursal' : 'Branch'}</span>
                <span className="text-[#F4EFE8] font-medium">{branch.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A7A19A] text-sm">{isEs ? 'Barbero' : 'Barber'}</span>
                <span className="text-[#F4EFE8] font-medium">{confirmation.barberName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A7A19A] text-sm">{isEs ? 'Servicio' : 'Service'}</span>
                <span className="text-[#F4EFE8] font-medium">{confirmation.serviceName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A7A19A] text-sm">{isEs ? 'Fecha' : 'Date'}</span>
                <span className="text-[#F4EFE8] font-medium">{confirmation.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A7A19A] text-sm">{isEs ? 'Hora' : 'Time'}</span>
                <span className="text-[#F4EFE8] font-medium">{confirmation.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A7A19A] text-sm">{isEs ? 'Precio' : 'Price'}</span>
                <span className="text-[#C47B4A] font-bold">{formatCurrency(confirmation.price)}</span>
              </div>
            </div>

            <Button
              variant="primary"
              className="w-full"
              onClick={() => {
                setConfirmation(null);
                router.push('/');
              }}
            >
              {isEs ? 'Volver al inicio' : 'Back to home'}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-headline text-2xl font-bold text-[#F4EFE8] tracking-[-0.4px]">
            {isEs ? 'Reservar cita' : 'Book appointment'}
          </h1>
          <p className="text-sm text-[#A7A19A] mt-1">
            {branch.name} · {branch.address}
          </p>
        </div>
        <Link href="/" className="text-sm text-[#C47B4A] hover:text-[#D48B5A]">
          {isEs ? '← Volver' : '← Back'}
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {isEs ? 'Nueva reserva' : 'New reservation'}
          </CardTitle>
          <CardDescription>
            {isEs
              ? 'Selecciona barbero, servicio, fecha y hora para tu cita.'
              : 'Select barber, service, date and time for your appointment.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <Input
                label={isEs ? 'Nombre completo' : 'Full name'}
                placeholder="Juan Pérez"
                value={formCustomerName}
                onChange={(e) => setFormCustomerName(e.target.value)}
                leftIcon={<User className="w-4 h-4" />}
                required
              />
              <Input
                label={isEs ? 'Teléfono' : 'Phone'}
                placeholder="+52 55 0000 0000"
                value={formCustomerPhone}
                onChange={(e) => setFormCustomerPhone(e.target.value)}
                leftIcon={<Phone className="w-4 h-4" />}
                required
              />
              <Input
                label={isEs ? 'Notas (opcional)' : 'Notes (optional)'}
                placeholder="Fade bajo, navaja tibia..."
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
              />
            </div>
            <div className="space-y-4">
              <Select
                label={isEs ? 'Barbero' : 'Barber'}
                value={formBarberId}
                onChange={(e) => setFormBarberId(e.target.value)}
                options={branchBarbers.map((b) => ({
                  value: b.id,
                  label: `${b.name} — ${isEs ? b.role : b.roleEn}`,
                }))}
                required
              />
              <Select
                label={isEs ? 'Servicio' : 'Service'}
                value={formServiceId}
                onChange={(e) => setFormServiceId(e.target.value)}
                options={branchServices.map((s) => ({
                  value: s.id,
                  label: `${isEs ? s.name : s.nameEn} — ${formatCurrency(s.price)} (${s.durationMin} min)`,
                }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Input
                label={isEs ? 'Fecha' : 'Date'}
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                required
                min={new Date().toISOString().slice(0, 10)}
              />
            </div>
            <div>
              <Select
                label={isEs ? 'Hora' : 'Time'}
                value={formTime}
                onChange={(e) => setFormTime(e.target.value)}
                options={availableTimes.map((t) => ({ value: t, label: t }))}
                required
              />
              {availableTimes.length === 0 && (
                <p className="text-xs text-[#D65F5F] mt-2">
                  {isEs ? 'No hay horarios disponibles este día.' : 'No available times this day.'}
                </p>
              )}
            </div>
          </div>

          {selectedService && (
            <div className="p-4 rounded-[10px] bg-[#171717] border border-[#2B2B2B]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#A7A19A]">{isEs ? 'Servicio seleccionado' : 'Selected service'}</p>
                  <p className="font-medium text-[#F4EFE8]">
                    {isEs ? selectedService.name : selectedService.nameEn}
                  </p>
                  <p className="text-xs text-[#A7A19A] mt-0.5">
                    {selectedService.durationMin} min
                  </p>
                </div>
                <span className="text-[#C47B4A] font-bold text-lg tabular-nums">
                  {formatCurrency(selectedService.price)}
                </span>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="pt-6">
          <Button
            variant="primary"
            className="w-full"
            onClick={handleSubmit}
            disabled={isSubmitting || availableTimes.length === 0 || !selectedService}
          >
            {isSubmitting
              ? isEs
                ? 'Reservando...'
                : 'Booking...'
              : isEs
              ? 'Confirmar cita'
              : 'Confirm appointment'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
