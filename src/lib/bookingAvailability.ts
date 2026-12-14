import type { Appointment, BranchId } from '@/types/barberos';

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function hasBarberTimeConflict(
  appointments: Appointment[],
  params: {
    branchId: BranchId;
    barberId: string;
    date: string;
    time: string;
    durationMin: number;
  }
): boolean {
  const start = timeToMinutes(params.time);
  const end = start + params.durationMin;

  return appointments.some((apt) => {
    if (apt.status === 'cancelled') return false;
    if (apt.branchId !== params.branchId) return false;
    if (apt.barberId !== params.barberId) return false;
    if (apt.date !== params.date) return false;

    const aptStart = timeToMinutes(apt.time);
    const aptEnd = aptStart + (apt.durationMin || 30);
    return start < aptEnd && end > aptStart;
  });
}

export function getAvailableTimeSlots(
  appointments: Appointment[],
  params: {
    branchId: BranchId;
    barberId: string;
    date: string;
    durationMin: number;
    openHour?: number;
    closeHour?: number;
  }
): string[] {
  const openHour = params.openHour ?? 9;
  const closeHour = params.closeHour ?? 20;
  const slots: string[] = [];

  for (let h = openHour; h <= closeHour; h++) {
    for (const m of [0, 30]) {
      if (h === closeHour && m > 0) continue;
      const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const conflict = hasBarberTimeConflict(appointments, {
        branchId: params.branchId,
        barberId: params.barberId,
        date: params.date,
        time,
        durationMin: params.durationMin,
      });
      if (!conflict) slots.push(time);
    }
  }

  return slots;
}
