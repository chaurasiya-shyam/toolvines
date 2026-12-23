import { defineToolTests } from '@/test-utils/tool-test-factory';
import RegexTester from './RegexTester';

defineToolTests({
  Component: RegexTester,
  toolId: 'regex-generator',
});
