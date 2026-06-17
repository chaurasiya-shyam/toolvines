import { defineToolTests } from '@/test-utils/tool-test-factory';
import RetirementSwitchCalculator from '@/components/tools/finance/RetirementSwitchCalculator';

defineToolTests({
  Component: RetirementSwitchCalculator,
  toolId: 'retirement-switch-calculator',
});
