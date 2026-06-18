import { defineToolTests } from '@/test-utils/tool-test-factory';
import SipCalculator from '@/components/tools/finance/SipCalculator';

defineToolTests({
  Component: SipCalculator,
  toolId: 'sip-calculator',
});
