import { defineToolTests } from '@/test-utils/tool-test-factory';
import HowItWorks from './HowItWorks';

defineToolTests({
  Component: () => <HowItWorks id="how-upi-works" />,
  toolId: 'how-upi-works',
});
