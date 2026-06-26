import { defineToolTests } from '@/test-utils/tool-test-factory';
import WordToPdf from './WordToPdf';

defineToolTests({
  Component: WordToPdf,
  toolId: 'word-to-pdf',
});
