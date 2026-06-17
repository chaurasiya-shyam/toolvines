import { defineToolTests } from '@/test-utils/tool-test-factory';
import PayrollBenefitsCalculator from '@/components/tools/finance/PayrollBenefitsCalculator';

defineToolTests({
  Component: PayrollBenefitsCalculator,
  toolId: 'payroll-benefits-calculator',
});
