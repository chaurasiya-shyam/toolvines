import { defineToolTests } from '@/test-utils/tool-test-factory';
import BusinessTaxCalculators from '@/components/tools/finance/BusinessTaxCalculators';

defineToolTests({
  Component: BusinessTaxCalculators,
  toolId: 'margin-calculator',
});
