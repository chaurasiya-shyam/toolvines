import { defineToolTests } from '@/test-utils/tool-test-factory';
import WhatIfTemplate from '../earth/WhatIfTemplate';

defineToolTests({
  Component: () => <WhatIfTemplate scenario="gravity-doubled" />,
  toolId: 'what-if-gravity-doubled',
});
