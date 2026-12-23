import { defineToolTests } from '@/test-utils/tool-test-factory';
import CodeFormatter from './CodeFormatter';

defineToolTests({
  Component: CodeFormatter,
  toolId: 'code-formatter',
});
