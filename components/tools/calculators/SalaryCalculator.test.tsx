import { defineToolTests } from '@/test-utils/tool-test-factory';
import SalaryCalculator from '@/components/tools/finance/SalaryCalculator';

defineToolTests({
  Component: SalaryCalculator,
  toolId: 'salary-calculator',
});
