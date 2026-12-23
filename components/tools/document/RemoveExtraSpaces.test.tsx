import { defineToolTests } from '@/test-utils/tool-test-factory';
import TextCleaner from './TextCleaner';

defineToolTests({
  Component: TextCleaner,
  toolId: 'remove-extra-spaces',
});
