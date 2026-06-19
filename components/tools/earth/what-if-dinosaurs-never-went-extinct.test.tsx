import { defineToolTests } from '@/test-utils/tool-test-factory';
import WhatIfTemplate from './WhatIfTemplate';

defineToolTests({
  Component: () => <WhatIfTemplate scenario="dinosaurs-never-went-extinct" />,
  toolId: 'what-if-dinosaurs-never-went-extinct',
});
