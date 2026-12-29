import { defineToolTests } from '@/test-utils/tool-test-factory';
import HowItWorks from './HowItWorks';

defineToolTests({
  Component: () => <HowItWorks id="how-gps-works" />,
  toolId: 'how-gps-works',
});
