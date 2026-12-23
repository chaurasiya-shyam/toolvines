import { defineToolTests } from '@/test-utils/tool-test-factory';
import TextDiffChecker from './TextDiffChecker';

defineToolTests({
  Component: TextDiffChecker,
  toolId: 'text-diff-checker',
});
