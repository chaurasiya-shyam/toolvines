import { defineToolTests } from '@/test-utils/tool-test-factory';
import WhatIfTemplate from '../earth/WhatIfTemplate';

defineToolTests({
  Component: () => <WhatIfTemplate scenario="dinosaurs-never-went-extinct" />,
  toolId: 'what-if-dinosaurs-never-went-extinct',
});
