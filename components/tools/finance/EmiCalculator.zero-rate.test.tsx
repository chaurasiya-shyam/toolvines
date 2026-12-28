import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import EmiCalculator from './EmiCalculator';

describe('EMI calculator', () => {
  test('a 0% loan shows the principal split over the months, not 0', () => {
    const { container } = render(<EmiCalculator tool={{ id: 'emi-calculator', name: 'EMI Calculator' } as never} />);
    const rate = container.querySelector('#emi-rate') as HTMLInputElement;
    fireEvent.change(rate, { target: { value: '0' } });
    // Default loan: 50,00,000 over 20 years = 240 months, so 20,833 a month.
    expect(screen.getAllByText(/20,833/).length).toBeGreaterThan(0);
  });
});
