import { defineToolTests } from '@/test-utils/tool-test-factory';
import BighaStateConverter from '@/components/tools/land/BighaStateConverter';

defineToolTests({
  Component: BighaStateConverter,
  toolId: 'bigha-state-converter',
});
