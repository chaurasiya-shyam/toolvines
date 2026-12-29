import { defineToolTests } from '@/test-utils/tool-test-factory';
import LoremIpsumGenerator from './LoremIpsumGenerator';

defineToolTests({
  Component: LoremIpsumGenerator,
  toolId: 'lorem-ipsum-generator',
});
