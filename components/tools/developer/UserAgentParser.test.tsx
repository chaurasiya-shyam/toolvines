import { defineToolTests } from '@/test-utils/tool-test-factory';
import DeveloperToolsEngine from './DeveloperToolsEngine';

defineToolTests({
  Component: DeveloperToolsEngine,
  toolId: 'user-agent-parser',
});
