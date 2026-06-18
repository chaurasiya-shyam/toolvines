import { defineToolTests } from '@/test-utils/tool-test-factory';
import Base64EncoderDecoder from './Base64EncoderDecoder';

defineToolTests({
  Component: Base64EncoderDecoder,
  toolId: 'base64-encoder-decoder',
});
