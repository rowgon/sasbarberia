import { render, act, fireEvent } from '@testing-library/react';
import { BarberOSProvider, useBarberOS } from '@/context/BarberOSContext';

function Counter() {
  const { barbers, toggleBarberAttendance, attendance } = useBarberOS();
  const barber = barbers[0];
  const count = attendance.filter((a) => a.barberId === barber.id).length;

  return (
    <div>
      <span data-testid="barber-count">{barbers.length}</span>
      <span data-testid="att-count">{count}</span>
      <button onClick={() => toggleBarberAttendance(barber.id)} data-testid="toggle">
        Toggle
      </button>
    </div>
  );
}

describe('BarberOSContext', () => {
  it('renders with initial barbers', () => {
    const { getByTestId } = render(
      <BarberOSProvider>
        <Counter />
      </BarberOSProvider>
    );
    expect(getByTestId('barber-count').textContent).toBe('3');
    expect(getByTestId('att-count').textContent).toBe('1');
  });

  it('toggles attendance on click', () => {
    const { getByTestId } = render(
      <BarberOSProvider>
        <Counter />
      </BarberOSProvider>
    );

    act(() => {
      fireEvent.click(getByTestId('toggle'));
    });

    expect(getByTestId('att-count').textContent).toBe('1');
  });
});