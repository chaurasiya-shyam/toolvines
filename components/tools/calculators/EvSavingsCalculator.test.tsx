import { defineToolTests } from '@/test-utils/tool-test-factory';
import EvVsPetrolSimulator from './EvVsPetrolSimulator';

defineToolTests({
  Component: EvVsPetrolSimulator,
  toolId: 'ev-savings-calculator',
});
