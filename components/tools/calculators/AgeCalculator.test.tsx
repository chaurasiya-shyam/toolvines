import { defineToolTests } from '@/test-utils/tool-test-factory';
import AgeCalculator from './AgeCalculator';
import { test, expect } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';

defineToolTests({
  Component: AgeCalculator,
  toolId: 'age-calculator',
  customTests() {
    test('both date fields use the exact same LocalDateInput pattern', () => {
      const { container } = render(<AgeCalculator />);
      
      const dateInputs = ['dob', 'target-date'];
      dateInputs.forEach(id => {
        const input = container.querySelector(`#${id}`);
        expect(input).toBeInTheDocument();
        
        // Find the calendar trigger button in the same input container
        const parent = input?.closest('.relative');
        const calendarBtn = parent?.querySelector('button[title="Open calendar"]');
        expect(calendarBtn).toBeInTheDocument();
      });
    });

    test('DOB and Target Date inputs sync correctly and trigger age calculation', () => {
      render(<AgeCalculator />);

      const dobInput = document.getElementById('dob') as HTMLInputElement;
      const targetDateInput = document.getElementById('target-date') as HTMLInputElement;

      expect(dobInput).toBeDefined();
      expect(targetDateInput).toBeDefined();

      // Simulate typing a valid DOB
      fireEvent.change(dobInput, { target: { value: '1995-06-15' } });

      // Simulate typing a valid Calculate Age on Date
      fireEvent.change(targetDateInput, { target: { value: '2026-06-21' } });

      // Verify inputs have correct values
      expect(dobInput.value).toBe('06/15/1995');
      expect(targetDateInput.value).toBe('06/21/2026');

      // Verify calculation runs and dashboard renders age results
      const yearsResult = screen.getByText('31');
      expect(yearsResult).toBeInTheDocument();

      const monthsResult = screen.getByText('0');
      expect(monthsResult).toBeInTheDocument();

      const daysResult = screen.getByText('6');
      expect(daysResult).toBeInTheDocument();
    });
  }
});
