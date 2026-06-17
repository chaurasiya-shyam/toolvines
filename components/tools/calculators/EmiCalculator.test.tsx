import { defineToolTests } from '@/test-utils/tool-test-factory';
import EmiLoanCalculator from '@/components/tools/finance/EmiLoanCalculator';

defineToolTests({
  Component: EmiLoanCalculator,
  toolId: 'emi-calculator',
});
