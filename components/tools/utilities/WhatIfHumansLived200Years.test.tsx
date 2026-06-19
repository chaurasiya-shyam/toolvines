import { defineToolTests } from '@/test-utils/tool-test-factory';
import WhatIfTemplate from '../earth/WhatIfTemplate';

defineToolTests({
  Component: () => <WhatIfTemplate scenario="lived-200-years" />,
  toolId: 'what-if-humans-lived-200-years',
});
