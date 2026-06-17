import { defineToolTests } from '@/test-utils/tool-test-factory';
import InterestInflationCalculators from '@/components/tools/finance/InterestInflationCalculators';

defineToolTests({
  Component: InterestInflationCalculators,
  toolId: 'compound-interest-calculator',
});
