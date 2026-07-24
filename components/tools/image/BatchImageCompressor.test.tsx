import { describe, it, expect } from 'vitest';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import BatchImageCompressor from './BatchImageCompressor';

defineToolTests({
  Component: BatchImageCompressor,
  toolId: 'batch-image-compressor',
});
