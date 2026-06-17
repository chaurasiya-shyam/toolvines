import { defineToolTests } from '@/test-utils/tool-test-factory';
import DemoMinifier from './DemoMinifier';

defineToolTests({
  Component: DemoMinifier,
  toolId: 'demo-minifier',
});
