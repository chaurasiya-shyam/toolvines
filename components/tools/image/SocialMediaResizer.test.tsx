import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import SocialMediaResizer from './SocialMediaResizer';
import type { Tool } from '@/lib/catalog';

// Standard contract tests
defineToolTests({
  Component: SocialMediaResizer,
  toolId: 'social-media-resizer',
});

// Custom unit tests
const mockTool: Tool = {
  id: 'social-media-resizer',
  name: 'Social Media Resizer',
  description: 'Crop and resize images',
  fullDescription: 'Full details',
  categoryId: 'image-tools',
  category: 'Image Tools',
  family: 'image',
  icon: '📸',
  rating: 4.9,
  reviews: 150,
  keywords: ['resize'],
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
  scale: vi.fn(),
  strokeRect: vi.fn(),
  roundRect: vi.fn(),
  createLinearGradient: vi.fn().mockReturnValue({
    addColorStop: vi.fn(),
  }),
});

describe('SocialMediaResizer Custom Tests', () => {
  it('renders the DropZone initially when no image is uploaded', () => {
    render(<SocialMediaResizer tool={mockTool} />);
    expect(screen.getByText(/Drop an image to resize/i)).toBeInTheDocument();
  });
});
