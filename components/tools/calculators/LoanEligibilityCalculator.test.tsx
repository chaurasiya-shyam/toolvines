import { defineToolTests } from '@/test-utils/tool-test-factory';
import LoanEligibilityCalculator from '@/components/tools/finance/LoanEligibilityCalculator';

defineToolTests({
  Component: LoanEligibilityCalculator,
  toolId: 'loan-eligibility-calculator',
});
