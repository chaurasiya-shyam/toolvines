import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import ImageCollageMaker from './ImageCollageMaker';
import type { Tool } from '@/lib/catalog';

// Standard contract tests
defineToolTests({
  Component: ImageCollageMaker,
  toolId: 'image-collage-maker',
});

// Custom unit tests
const mockTool: Tool = {
  id: 'image-collage-maker',
  name: 'Image Collage Maker',
  description: 'Create image collages',
  fullDescription: 'Full details',
  categoryId: 'image-tools',
  category: 'Image Tools',
  family: 'image',
  icon: '🎨',
  rating: 4.8,
  reviews: 120,
  keywords: ['collage'],
};

// Mock HTMLCanvasElement context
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
  measureText: vi.fn().mockReturnValue({ width: 100 }),
  fillText: vi.fn(),
});

describe('ImageCollageMaker Custom Tests', () => {
  it('renders the DropZone initially when no photos are uploaded', () => {
    render(<ImageCollageMaker tool={mockTool} />);
    expect(screen.getByText(/Drop photos here to start/i)).toBeInTheDocument();
  });
});
