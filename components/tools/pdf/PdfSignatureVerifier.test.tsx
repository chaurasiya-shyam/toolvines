import { defineToolTests } from '@/test-utils/tool-test-factory';
import PdfToolsEngine from './PdfToolsEngine';

defineToolTests({
  Component: PdfToolsEngine,
  toolId: 'pdf-signature-verifier',
});
