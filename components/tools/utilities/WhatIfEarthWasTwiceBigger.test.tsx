import { defineToolTests } from '@/test-utils/tool-test-factory';
import WhatIfTemplate from '../earth/WhatIfTemplate';

defineToolTests({
  Component: () => <WhatIfTemplate scenario="earth-twice-bigger" />,
  toolId: 'what-if-earth-was-twice-bigger',
});
