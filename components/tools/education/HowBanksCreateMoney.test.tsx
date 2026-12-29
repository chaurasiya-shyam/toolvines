import { defineToolTests } from '@/test-utils/tool-test-factory';
import HowItWorks from './HowItWorks';

defineToolTests({
  Component: () => <HowItWorks id="how-banks-create-money" />,
  toolId: 'how-banks-create-money',
});
