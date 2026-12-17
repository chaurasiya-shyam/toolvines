import { defineToolTests } from '@/test-utils/tool-test-factory';
import HumanBodyExplorer from '@/components/tools/image/HumanBodyExplorer';

defineToolTests({
  Component: HumanBodyExplorer,
  toolId: 'human-body-explorer',
});
