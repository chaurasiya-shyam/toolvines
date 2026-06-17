import { defineToolTests } from '@/test-utils/tool-test-factory';
import DemoFormatter from './DemoFormatter';

defineToolTests({
  Component: DemoFormatter,
  toolId: 'demo-formatter',
});
