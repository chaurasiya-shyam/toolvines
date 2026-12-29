import { defineToolTests } from '@/test-utils/tool-test-factory';
import DuplicateLineRemover from './DuplicateLineRemover';

defineToolTests({
  Component: DuplicateLineRemover,
  toolId: 'remove-duplicate-lines',
});
