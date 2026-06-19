import { defineToolTests } from '@/test-utils/tool-test-factory';
import WhatIfTemplate from './WhatIfTemplate';

defineToolTests({
  Component: () => <WhatIfTemplate scenario="earth-twice-bigger" />,
  toolId: 'what-if-earth-was-twice-bigger',
});
