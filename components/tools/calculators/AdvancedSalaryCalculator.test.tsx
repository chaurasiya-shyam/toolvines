import { defineToolTests } from '@/test-utils/tool-test-factory';
import AdvancedSalaryCalculator from '@/components/tools/finance/AdvancedSalaryCalculator';

defineToolTests({
  Component: AdvancedSalaryCalculator,
  toolId: 'advanced-salary-calculator',
});
