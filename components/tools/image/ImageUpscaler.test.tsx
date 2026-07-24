import { describe, it, expect } from 'vitest';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageUpscaler from './ImageUpscaler';

defineToolTests({
  Component: ImageUpscaler,
  toolId: 'image-upscaler',
});
