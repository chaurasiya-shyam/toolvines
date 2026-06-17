import { defineToolTests } from '@/test-utils/tool-test-factory';
import UrlEncoder from './UrlEncoder';

defineToolTests({
  Component: UrlEncoder,
  toolId: 'url-encoder',
});
