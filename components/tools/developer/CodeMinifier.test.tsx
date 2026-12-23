import { defineToolTests } from '@/test-utils/tool-test-factory';
import CodeMinifier from './CodeMinifier';

defineToolTests({
  Component: CodeMinifier,
  toolId: 'code-minifier',
});
