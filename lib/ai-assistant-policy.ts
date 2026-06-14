import type { Tool } from '@/lib/mock-data';

export type ToolAssistantUiConfig = {
  title: string;
  badgeText: string;
  description: string;
  placeholder: string;
  hints: string[];
  ctaLabel: string;
};

const IMAGE_RESIZER_CONFIG: ToolAssistantUiConfig = {
  title: 'Paste Photo Requirement Details',
  badgeText: 'Smart Requirement Parser',
  description:
    'Paste exam or form rules and ToolVines will map dimensions, target size, quality, and format into ready-to-use settings.',
  placeholder: 'Example: SSC photo 200x230 under 50KB JPG',
  hints: [
    'SSC photo 200x230 under 50KB JPG',
    'Passport photo 300x300 JPEG quality 80',
    'Signature 300x80 JPG below 20KB',
  ],
  ctaLabel: 'Apply Requirements',
};

const IMAGE_COMPRESSOR_CONFIG: ToolAssistantUiConfig = {
  title: 'Describe Compression Target',
  badgeText: 'Smart Compression Setup',
  description:
    'Describe your size and format constraints in plain language to auto-configure compression settings quickly.',
  placeholder: 'Example: compress to under 100KB webp quality 70',
  hints: [
    'under 50KB JPG quality 75',
    'compress to 200KB PNG',
    'webp quality 70 under 100KB',
  ],
  ctaLabel: 'Auto-Fill Settings',
};

export function getAssistantConfigForTool(tool: Tool): ToolAssistantUiConfig | null {
  if (tool.id === 'image-resizer') {
    return IMAGE_RESIZER_CONFIG;
  }

  if (tool.id === 'image-compressor') {
    return IMAGE_COMPRESSOR_CONFIG;
  }

  // Non-image tools have direct controls where AI adds friction without additional value.
  return null;
}
