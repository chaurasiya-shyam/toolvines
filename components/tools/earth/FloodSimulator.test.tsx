import { defineToolTests } from '@/test-utils/tool-test-factory';
import FloodSimulator from './FloodSimulator';

defineToolTests({
  Component: FloodSimulator,
  toolId: 'flood-simulator',
});
