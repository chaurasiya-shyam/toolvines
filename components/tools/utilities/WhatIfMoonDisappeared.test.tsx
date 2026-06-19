import { defineToolTests } from '@/test-utils/tool-test-factory';
import WhatIfTemplate from '../earth/WhatIfTemplate';

defineToolTests({
  Component: () => <WhatIfTemplate scenario="moon-disappeared" />,
  toolId: 'what-if-moon-disappeared',
});
