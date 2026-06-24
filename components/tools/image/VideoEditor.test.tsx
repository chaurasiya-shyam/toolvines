import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import VideoEditor from './VideoEditor';

// Mock Canvas 2D context
HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
  clearRect: vi.fn(),
  fillRect: vi.fn(),
  drawImage: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  stroke: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  rect: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
  scale: vi.fn(),
  strokeRect: vi.fn(),
  roundRect: vi.fn(),
  createLinearGradient: vi.fn().mockReturnValue({
    addColorStop: vi.fn(),
  }),
  measureText: vi.fn().mockReturnValue({ width: 100 }),
  fillText: vi.fn(),
  strokeText: vi.fn(),
});

// Mock browser APIs not available in jsdom
vi.stubGlobal('navigator', {
  mediaDevices: {
    getUserMedia: vi.fn().mockResolvedValue({}),
    getDisplayMedia: vi.fn().mockResolvedValue({}),
  },
});

defineToolTests({
  Component: VideoEditor,
  toolId: 'video-editor',
});
