import { Suspense } from 'react';
import { BookingClient } from './BookingClient';

export default function BookingPage() {
  return (
    <Suspense fallback={<div>Cargando...</div>}>
      <BookingClient />
    </Suspense>
  );
}
