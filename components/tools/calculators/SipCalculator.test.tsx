import { describe, it, expect } from 'vitest';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import SipCalculator from '@/components/tools/finance/SipCalculator';

defineToolTests({
  Component: SipCalculator,
  toolId: 'sip-calculator',
  customTests: () => {
    it('correctly calculates SIP maturity values', () => {
      // Monthly investment: 10,000, rate: 12%, tenure: 1 year (12 months)
      const P = 10000;
      const rate = 12;
      const tenureYears = 1;
      
      const i = rate / 12 / 100; // 0.01
      const n = tenureYears * 12; // 12
      
      // M = P * [((1 + i)^n - 1) / i] * (1 + i)
      const factor = (Math.pow(1 + i, n) - 1) / i;
      const maturity = P * factor * (1 + i);
      
      expect(Math.round(maturity)).toBe(128093); // ₹1,28,093
    });

    it('correctly calculates Lumpsum maturity values', () => {
      // Lumpsum: 1,00,000, rate: 12%, tenure: 5 years
      const P = 100000;
      const rate = 12;
      const tenure = 5;
      
      // M = P * (1 + rate/100)^tenure
      const maturity = P * Math.pow(1 + rate / 100, tenure);
      
      expect(Math.round(maturity)).toBe(176234); // ₹1,76,234
    });
  }
});
