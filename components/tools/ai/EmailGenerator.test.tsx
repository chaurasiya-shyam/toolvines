// email-generator has been retired and redirects to /tools/ai-email-writer (301 permanent).
// This test file is kept as a placeholder to document the migration.
// The ai-email-writer tool is covered by EmailGenerator.test.tsx equivalent in ai-email-writer tests.
import { defineToolTests } from '@/test-utils/tool-test-factory';
import AiProductivityEngine from './AiProductivityEngine';

defineToolTests({
  Component: AiProductivityEngine,
  toolId: 'ai-email-writer',
});
