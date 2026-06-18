import { defineToolTests } from '@/test-utils/tool-test-factory';
import AiProductivityEngine from './AiProductivityEngine';

defineToolTests({
  Component: AiProductivityEngine,
  toolId: 'excel-formula-generator',
});
