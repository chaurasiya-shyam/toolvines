import { defineToolTests } from '@/test-utils/tool-test-factory';
import AiProductivityEngine from './AiProductivityEngine';

defineToolTests({
  Component: AiProductivityEngine,
  toolId: 'ai-job-description-generator',
});
