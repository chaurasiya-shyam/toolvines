import type { ToolManifest } from '@/lib/catalog/types';

export const screenshotMockupSuiteManifest: ToolManifest = {
  toolId: 'screenshot-mockup-suite',
  assistant: {
    title: 'Describe Mockup Requirement',
    badgeText: 'Smart Layout Creator',
    description: 'Describe the device frame, background colors, and formatting style to automatically configure the canvas workspace.',
    placeholder: 'Example: Chrome browser frame with purple gradient background and hard shadow',
    hints: [
      'iPhone mockup with soft shadow on mesh gradient background',
      'Dark theme code block with JS syntax and Safari window controls',
      'YouTube thumbnail preview tool with mobile visibility rating',
      'Side-by-side before/after comparison layout with orange accent',
    ],
    ctaLabel: 'Apply Configuration',
  },
  presets: [
    {
      id: 'beautifier-mesh',
      label: 'Beautifier (Mesh Gradient)',
      description: 'Stunning mesh gradient background with rounded borders and floating shadows.',
      suggestion: { notes: 'mode:beautifier bg:mesh shadow:floating rounded:24' },
    },
    {
      id: 'chrome-mockup',
      label: 'Chrome Browser Frame',
      description: 'Clean vector browser window frame with URL input, tabs, and shadow.',
      suggestion: { notes: 'mode:browser frame:chrome bg:solid url:https://myproduct.com' },
    },
    {
      id: 'device-iphone',
      label: 'iPhone Mockup Wrapper',
      description: 'Professional vertical iPhone device wrap with side accent reflection.',
      suggestion: { notes: 'mode:device device:iphone angle:0 bg:blur shadow:soft' },
    },
    {
      id: 'code-carbon',
      label: 'Syntax Code Block (Carbon)',
      description: 'Premium dark-theme code box wrapper with traffic light controls.',
      suggestion: { notes: 'mode:code theme:dark language:javascript padding:40' },
    },
    {
      id: 'before-after-split',
      label: 'Split Before / After Slider',
      description: 'Interactive sliding split-pane view to showcase product upgrades.',
      suggestion: { notes: 'mode:comparison layout:slider split:50' },
    },
  ],
  schema: {
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 6,
  },
};
