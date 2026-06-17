import { defineToolTests } from '@/test-utils/tool-test-factory';
import InvestmentCalculators from '@/components/tools/finance/InvestmentCalculators';

defineToolTests({
  Component: InvestmentCalculators,
  toolId: 'sip-calculator',
});
