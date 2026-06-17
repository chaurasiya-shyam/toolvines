import { defineToolTests } from '@/test-utils/tool-test-factory';
import AdvancedTaxCalculator from '@/components/tools/finance/AdvancedTaxCalculator';

defineToolTests({
  Component: AdvancedTaxCalculator,
  toolId: 'advanced-tax-calculator',
});
