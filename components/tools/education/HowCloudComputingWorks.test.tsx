import { defineToolTests } from '@/test-utils/tool-test-factory';
import HowItWorks from './HowItWorks';

defineToolTests({
  Component: () => <HowItWorks id="how-cloud-computing-works" />,
  toolId: 'how-cloud-computing-works',
});
