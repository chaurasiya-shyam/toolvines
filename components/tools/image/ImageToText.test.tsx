import { describe, it, expect } from 'vitest';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageToText from './ImageToText';

defineToolTests({
  Component: ImageToText,
  toolId: 'image-to-text',
});
