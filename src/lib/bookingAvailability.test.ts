import { describe, expect, it } from 'vitest';
import type { Appointment } from '@/types/barberos';
import { getAvailableTimeSlots, hasBarberTimeConflict } from './bookingAvailability';

const BASE_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1',
    branchId: 'centro',
    date: '2026-12-14',
    time: '10:00',
    customerId: 'cust-1',
    customerName: 'Fernando Reyes',
    barberId: 'barber-mateo',
    barberName: 'Mateo Silva',
    serviceId: 'svc-3',
    serviceName: 'Corte + Barba',
    durationMin: 60,
    price: 450,
    status: 'confirmed',
  },
  {
    id: 'apt-2',
    branchId: 'centro',
    date: '2026-12-14',
    time: '12:00',
    customerId: 'cust-2',
    customerName: 'Luis Mendoza',
    barberId: 'barber-mateo',
    barberName: 'Mateo Silva',
    serviceId: 'svc-1',
    serviceName: 'Corte Clásico',
    durationMin: 30,
    price: 280,
    status: 'cancelled',
  },
];

describe('bookingAvailability', () => {
  it('blocks overlapping slots for the selected barber based on service duration', () => {
    const slots = getAvailableTimeSlots(BASE_APPOINTMENTS, {
      branchId: 'centro',
      barberId: 'barber-mateo',
      date: '2026-12-14',
      durationMin: 30,
      openHour: 9,
      closeHour: 12,
    });

    expect(slots).toContain('09:30');
    expect(slots).not.toContain('10:00');
    expect(slots).not.toContain('10:30');
    expect(slots).toContain('11:00');
  });

  it('does not block other barbers at the same branch and time', () => {
    const conflict = hasBarberTimeConflict(BASE_APPOINTMENTS, {
      branchId: 'centro',
      barberId: 'barber-carlos',
      date: '2026-12-14',
      time: '10:00',
      durationMin: 45,
    });

    expect(conflict).toBe(false);
  });

  it('ignores cancelled appointments when computing availability', () => {
    const conflict = hasBarberTimeConflict(BASE_APPOINTMENTS, {
      branchId: 'centro',
      barberId: 'barber-mateo',
      date: '2026-12-14',
      time: '12:00',
      durationMin: 30,
    });

    expect(conflict).toBe(false);
  });
});
