import { defineToolTests } from '@/test-utils/tool-test-factory';
import FreelancerBusinessTaxCalculator from '@/components/tools/finance/FreelancerBusinessTaxCalculator';

defineToolTests({
  Component: FreelancerBusinessTaxCalculator,
  toolId: 'freelancer-business-tax-calculator',
});
