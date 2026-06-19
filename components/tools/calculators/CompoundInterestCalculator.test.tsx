import { defineToolTests } from '@/test-utils/tool-test-factory';
import CompoundInterestSimulator from '@/components/tools/finance/CompoundInterestSimulator';

defineToolTests({
  Component: CompoundInterestSimulator,
  toolId: 'compound-interest-calculator',
});
