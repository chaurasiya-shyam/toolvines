import { defineToolTests } from '@/test-utils/tool-test-factory';
import PercentageCalculator from '@/components/tools/calculators/PercentageCalculator';

defineToolTests({
  Component: PercentageCalculator,
  toolId: 'percentage-calculator',
});
