import { defineToolTests } from '@/test-utils/tool-test-factory';
import EmiCalculator from '@/components/tools/finance/EmiCalculator';

defineToolTests({
  Component: EmiCalculator,
  toolId: 'emi-calculator',
});
