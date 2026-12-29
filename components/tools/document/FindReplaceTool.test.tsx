import { defineToolTests } from '@/test-utils/tool-test-factory';
import FindReplaceTool from './FindReplaceTool';

defineToolTests({
  Component: FindReplaceTool,
  toolId: 'find-replace-tool',
});
