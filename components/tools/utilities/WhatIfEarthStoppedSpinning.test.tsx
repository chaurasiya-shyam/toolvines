import { defineToolTests } from '@/test-utils/tool-test-factory';
import WhatIfTemplate from '../earth/WhatIfTemplate';

defineToolTests({
  Component: () => <WhatIfTemplate scenario="stopped-spinning" />,
  toolId: 'what-if-earth-stopped-spinning',
});
