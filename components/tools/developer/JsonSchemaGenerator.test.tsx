import { defineToolTests } from '@/test-utils/tool-test-factory';
import JsonWorkbench from './JsonWorkbench';

defineToolTests({
  Component: JsonWorkbench,
  toolId: 'json-schema-generator',
});
