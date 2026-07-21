import type { Category, FaqItem, HomeFeature, HomeStep, Tool } from '@/lib/catalog/types';
import { validateCatalogDataOrThrow } from '@/lib/catalog/schemas';
import { aiTools } from '@/lib/catalog/tools/ai-tools';
import { calculatorTools } from '@/lib/catalog/tools/calculators';
import { documentTools } from '@/lib/catalog/tools/document-tools';
import { imageTools } from '@/lib/catalog/tools/image-tools';
import { pdfTools } from '@/lib/catalog/tools/pdf-tools';
import { developerTools, utilityTools } from '@/lib/catalog/tools/utilities';
import { landTools } from '@/lib/catalog/tools/land';
import { financeTools } from '@/lib/catalog/tools/finance';
import { spaceAstronomyTools } from '@/lib/catalog/tools/space-astronomy';
import { explainersTools } from '@/lib/catalog/tools/explainers';
import { earthSimulationTools } from '@/lib/catalog/tools/earth-simulations';
import { annotationTools } from '@/lib/catalog/tools/annotation-tools';

export const categories: Category[] = [
  {
    id: 'pdf-tools',
    name: 'PDF Tools',
    icon: '📘',
    description: 'Split, merge, and convert PDF files with browser-based workflows.',
    subdomain: 'pdf',
    isCore: true,
    type: 'core',
  },
  {
    id: 'image-tools',
    name: 'Image Tools',
    icon: '🖼️',
    description: 'Resize, compress, and optimize images without leaving your browser.',
    subdomain: 'image',
    isCore: true,
    type: 'core',
  },
  {
    id: 'video-tools',
    name: 'Video Tools',
    icon: '🎬',
    description: 'Edit, trim, crop, reframe, and add overlays or captions to videos in your browser.',
    subdomain: 'video',
    isCore: true,
    type: 'core',
  },
  {
    id: 'document-tools',
    name: 'Document Tools',
    icon: '📝',
    description: 'Edit text content, extract copy, and clean document formatting quickly.',
    isCore: true,
    type: 'core',
  },
  {
    id: 'design-studio',
    name: 'Design Studio',
    icon: '🎨',
    description: 'Design and customize professional document layouts, resumes, and biodatas using drag-and-drop canvas tools.',
    subdomain: 'design',
    isCore: true,
    type: 'core',
  },
  {
    id: 'ai-tools',
    name: 'AI Tools',
    icon: '🤖',
    description: 'Productivity-first AI helpers for summaries, rewrites, and idea generation.',
    subdomain: 'ai',
    isCore: true,
    type: 'core',
  },
  {
    id: 'calculators',
    name: 'Calculators',
    icon: '🧮',
    description: 'Accurate everyday calculators for age, finance, and health metrics.',
    subdomain: 'calculators',
    isCore: true,
    type: 'core',
  },
  {
    id: 'utilities',
    name: 'Utilities',
    icon: '🧰',
    description: 'Small, dependable utilities for quick formatting and conversion tasks.',
    isCore: true,
    type: 'core',
  },
  {
    id: 'developer-tools',
    name: 'Developer Tools',
    icon: '🧪',
    description: 'Developer-focused tools for formatting, encoding, debugging, and productivity workflows.',
    subdomain: 'developer',
    isCore: true,
    type: 'core',
  },
  {
    id: 'annotation-tools',
    name: 'Annotation Tools',
    icon: '🏷️',
    description: 'Universal browser-first dataset builder and image annotator tools.',
    subdomain: 'annotation',
    isCore: true,
    type: 'core',
  },
  {
    id: 'land-measurement-tools',
    name: 'Land & Property Tools',
    icon: '🏡',
    description: 'Convert regional land measurement units, calculate plot space ratios, and estimate construction volume.',
    subdomain: 'property',
    isCore: true,
    type: 'core',
  },
  {
    id: 'finance-calculators',
    name: 'Finance Calculators',
    icon: '💵',
    description: 'Calculate loan EMIs, investment compounding returns, salary payouts, GST, and profit margins.',
    subdomain: 'finance',
    isCore: true,
    type: 'core',
  },
  {
    id: 'space-astronomy-tools',
    name: 'Space & Astronomy Tools',
    icon: '🌌',
    description: 'Track satellites in real-time, predict passes, and visualize orbits on 2D and 3D maps.',
    subdomain: 'space',
    isCore: true,
    type: 'core',
  },
  {
    id: 'explainers',
    name: 'How It Works Explainers',
    icon: '💡',
    description: 'Visual step-by-step explainers detailing how modern technology, networks, and financial systems operate.',
    isCore: false,
    type: 'explainer',
  },
  {
    id: 'earth-simulation-tools',
    name: 'Earth, Geography & Simulation Tools',
    icon: '🌍',
    description: 'Explore geographic antipodes, day/night terminators, simulated internet routes, flood risks, and what-if scenarios.',
    isCore: false,
    type: 'fun-fact',
  },
  {
    id: 'marketing-tools',
    name: 'Marketing Tools',
    icon: '📈',
    description: 'Calculate campaign CPM, click-through rates, ROI metrics, and ad budgets online.',
    isCore: true,
    type: 'core',
  },
  {
    id: 'social-media-tools',
    name: 'Social Media Tools',
    icon: '📱',
    description: 'Optimize photos for Instagram, WhatsApp, and crop visual presets for social sharing.',
    isCore: true,
    type: 'core',
  },
];

export const tools: Tool[] = [
  ...imageTools,
  ...pdfTools,
  ...documentTools,
  ...aiTools,
  ...calculatorTools,
  ...developerTools,
  ...utilityTools,
  ...landTools,
  ...financeTools,
  ...spaceAstronomyTools,
  ...explainersTools,
  ...earthSimulationTools,
  ...annotationTools,
].map((tool) => {
  if (tool.fullDescription?.includes('is an advanced, free online tool')) {
    const lowerDesc = tool.description.charAt(0).toLowerCase() + tool.description.slice(1);
    return {
      ...tool,
      fullDescription: `${tool.name} is a secure, free browser-based calculator to ${lowerDesc} instantly. Key in your numeric inputs and get real-time results computed entirely on your device with zero server uploads.`,
    };
  }
  return tool;
});

export const faqs: FaqItem[] = [
  {
    question: 'Are files uploaded to your servers?',
    answer:
      'For tools that run in-browser, files stay on your device. If a tool requires server processing, that is clearly labeled before upload.',
  },
  {
    question: 'Do I need an account to use ToolVines?',
    answer:
      'No account is required for core tools. Optional accounts will be used later for saved history and workspace preferences.',
  },
  {
    question: 'Is ToolVines mobile friendly?',
    answer:
      'Yes. Every tool page is optimized for touch interactions, compact controls, and readable output on small screens.',
  },
  {
    question: 'What file formats are supported?',
    answer:
      'Support varies by tool. Each tool page lists accepted formats and limits directly above the interface.',
  },
  {
    question: 'How do I find similar tools?',
    answer:
      'Use category pages and the Related Tools section inside each tool page to discover alternatives quickly.',
  },
];

export const homeFeatures: HomeFeature[] = [
  {
    title: 'Fast Browser Workflows',
    description: 'Open a tool and start immediately with focused interfaces and practical defaults.',
    icon: 'zap',
    tone: 'bg-indigo-100 text-indigo-700',
  },
  {
    title: 'Privacy by Design',
    description: 'Tools prioritize local processing and clearly explain when data leaves your browser.',
    icon: 'shield',
    tone: 'bg-cyan-100 text-cyan-700',
  },
  {
    title: 'Clean, Consistent UX',
    description: 'Unified controls and spacing make every tool familiar, even when the task changes.',
    icon: 'gem',
    tone: 'bg-teal-100 text-teal-700',
  },
  {
    title: 'Built for Mobile',
    description: 'Layouts are optimized for touch screens, quick uploads, and readable controls.',
    icon: 'smartphone',
    tone: 'bg-slate-100 text-slate-700',
  },
  {
    title: 'Focused Interfaces',
    description: 'No extra marketing steps between you and the tool functionality you came to use.',
    icon: 'sparkles',
    tone: 'bg-indigo-100 text-indigo-700',
  },
  {
    title: 'Continuous Improvements',
    description: 'We ship iterative UX and performance upgrades based on real usage patterns.',
    icon: 'support',
    tone: 'bg-cyan-100 text-cyan-700',
  },
];

export const homeSteps: HomeStep[] = [
  {
    title: 'Pick a Tool',
    description: 'Choose from PDF, image, document, AI, calculator, and utility categories.',
  },
  {
    title: 'Use It Instantly',
    description: 'The interface opens directly on the tool page with no extra action required.',
  },
  {
    title: 'Adjust Settings',
    description: 'Tune options such as size, format, or output style for your exact workflow.',
  },
  {
    title: 'Download Output',
    description: 'Export your results right away and move on to the next task.',
  },
];

validateCatalogDataOrThrow({
  categories,
  tools,
});
