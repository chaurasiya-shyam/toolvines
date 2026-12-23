import { defineToolTests } from '@/test-utils/tool-test-factory';
import SlugGenerator from './SlugGenerator';

defineToolTests({
  Component: SlugGenerator,
  toolId: 'slug-generator',
});
