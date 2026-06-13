export type ToolFamily = 'image' | 'pdf' | 'document' | 'ai' | 'calculator' | 'utility';

export interface Tool {
  id: string;
  name: string;
  description: string;
  fullDescription: string;
  categoryId: string;
  category: string;
  family: ToolFamily;
  icon: string;
  rating: number;
  reviews: number;
  featured?: boolean;
  available?: boolean;
  keywords: string[];
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export interface HomeFeature {
  title: string;
  description: string;
  icon: 'zap' | 'shield' | 'gem' | 'smartphone' | 'sparkles' | 'support';
  tone: string;
}

export interface HomeStep {
  title: string;
  description: string;
}

export const categories: Category[] = [
  {
    id: 'pdf-tools',
    name: 'PDF Tools',
    icon: '📘',
    description: 'Split, merge, and convert PDF files with browser-based workflows.',
  },
  {
    id: 'image-tools',
    name: 'Image Tools',
    icon: '🖼️',
    description: 'Resize, compress, and optimize images without leaving your browser.',
  },
  {
    id: 'document-tools',
    name: 'Document Tools',
    icon: '📝',
    description: 'Edit text content, extract copy, and clean document formatting quickly.',
  },
  {
    id: 'ai-tools',
    name: 'AI Tools',
    icon: '🤖',
    description: 'Productivity-first AI helpers for summaries, rewrites, and idea generation.',
  },
  {
    id: 'calculators',
    name: 'Calculators',
    icon: '🧮',
    description: 'Accurate everyday calculators for age, finance, and health metrics.',
  },
  {
    id: 'utilities',
    name: 'Utilities',
    icon: '🧰',
    description: 'Small, dependable utilities for quick formatting and conversion tasks.',
  },
];

export const tools: Tool[] = [
  {
    id: 'image-resizer',
    name: 'Image Resizer',
    description: 'Resize JPG, PNG, and WebP images with live preview and download.',
    fullDescription:
      'Adjust image dimensions with instant preview. Keep aspect ratio locked, fine-tune width and height, and download your resized file in seconds.',
    categoryId: 'image-tools',
    category: 'Image Tools',
    family: 'image',
    icon: '🪄',
    rating: 4.9,
    reviews: 842,
    featured: true,
    keywords: ['resize image', 'image dimensions', 'jpg resizer', 'png resizer'],
  },
  {
    id: 'image-compressor',
    name: 'Image Compressor',
    description: 'Reduce image file size while preserving visual quality.',
    fullDescription:
      'Compress screenshots and photos for faster uploads and pages. Choose a quality level and export optimized results for web or docs.',
    categoryId: 'image-tools',
    category: 'Image Tools',
    family: 'image',
    icon: '🗜️',
    rating: 4.8,
    reviews: 612,
    featured: true,
    keywords: ['compress image', 'reduce jpg size', 'optimize webp'],
  },
  {
    id: 'pdf-merger',
    name: 'PDF Merger',
    description: 'Combine multiple PDF files into one organized output.',
    fullDescription:
      'Upload your files, reorder pages, and merge into a single PDF workflow. Designed for reports, forms, and client-ready bundles.',
    categoryId: 'pdf-tools',
    category: 'PDF Tools',
    family: 'pdf',
    icon: '📎',
    rating: 4.7,
    reviews: 551,
    featured: true,
    keywords: ['merge pdf', 'combine pdf files', 'pdf organizer'],
  },
  {
    id: 'pdf-page-extractor',
    name: 'PDF Page Extractor',
    description: 'Select specific page ranges and create a clean PDF export.',
    fullDescription:
      'Extract the exact pages you need by entering page ranges, then export a focused document for sharing or review.',
    categoryId: 'pdf-tools',
    category: 'PDF Tools',
    family: 'pdf',
    icon: '✂️',
    rating: 4.6,
    reviews: 301,
    keywords: ['extract pdf pages', 'split pdf', 'pdf page range'],
  },
  {
    id: 'doc-text-cleaner',
    name: 'Document Text Cleaner',
    description: 'Clean pasted document text, whitespace, and line breaks instantly.',
    fullDescription:
      'Paste raw text from docs or PDFs and clean spacing, duplicate lines, and formatting artifacts with one click.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🧽',
    rating: 4.8,
    reviews: 389,
    featured: true,
    keywords: ['clean document text', 'remove extra spaces', 'text formatter'],
  },
  {
    id: 'word-counter-pro',
    name: 'Word Counter',
    description: 'Count words, characters, and reading time for any content.',
    fullDescription:
      'Get real-time text stats including words, characters, sentences, and estimated reading time for essays, blogs, and reports.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '📏',
    rating: 4.7,
    reviews: 277,
    keywords: ['word counter', 'character counter', 'reading time checker'],
  },
  {
    id: 'ai-text-summarizer',
    name: 'AI Text Summarizer',
    description: 'Condense long text into concise summaries for faster reading.',
    fullDescription:
      'Paste long-form content and generate short summaries focused on key points. Ideal for research notes, articles, and meeting recap drafts.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '⚡',
    rating: 4.6,
    reviews: 468,
    featured: true,
    available: false,
    keywords: ['ai summarizer', 'text summary', 'article summary'],
  },
  {
    id: 'ai-paragraph-rewriter',
    name: 'AI Paragraph Rewriter',
    description: 'Rewrite paragraphs in clear, concise, or professional tones.',
    fullDescription:
      'Transform draft copy into cleaner wording with tone controls. Useful for emails, docs, and content edits.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '✍️',
    rating: 4.5,
    reviews: 255,
    available: false,
    keywords: ['rewrite text', 'ai rewriter', 'improve paragraph'],
  },
  {
    id: 'age-calculator',
    name: 'Age Calculator',
    description: 'Calculate exact age in years, months, and days.',
    fullDescription:
      'Enter date of birth and optionally a target date to calculate precise age. Great for forms, schools, and personal records.',
    categoryId: 'calculators',
    category: 'Calculators',
    family: 'calculator',
    icon: '🎂',
    rating: 4.9,
    reviews: 990,
    featured: true,
    keywords: ['age calculator', 'dob calculator', 'date difference'],
  },
  {
    id: 'bmi-calculator',
    name: 'BMI Calculator',
    description: 'Compute body mass index from height and weight inputs.',
    fullDescription:
      'Use metric values for height and weight to quickly calculate BMI and see a clear category label.',
    categoryId: 'calculators',
    category: 'Calculators',
    family: 'calculator',
    icon: '⚖️',
    rating: 4.7,
    reviews: 344,
    keywords: ['bmi calculator', 'health calculator', 'body mass index'],
  },
  {
    id: 'json-formatter',
    name: 'JSON Formatter',
    description: 'Format and validate JSON with readable indentation.',
    fullDescription:
      'Paste JSON, validate syntax, and output a clean, readable structure. Useful for API debugging and docs.',
    categoryId: 'utilities',
    category: 'Utilities',
    family: 'utility',
    icon: '🧩',
    rating: 4.8,
    reviews: 421,
    featured: true,
    keywords: ['json formatter', 'json validator', 'developer utility'],
  },
  {
    id: 'url-encoder',
    name: 'URL Encoder/Decoder',
    description: 'Encode and decode URL strings safely for web usage.',
    fullDescription:
      'Convert URLs to encoded format and decode them back instantly. Helpful for query strings and API testing.',
    categoryId: 'utilities',
    category: 'Utilities',
    family: 'utility',
    icon: '🔗',
    rating: 4.6,
    reviews: 218,
    keywords: ['url encode', 'url decode', 'query string tool'],
  },
];

export const faqs = [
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

export const navCategoryIds = categories.map((category) => category.id);

export function getCategoryById(id: string) {
  return categories.find((category) => category.id === id);
}

export function isToolAvailable(tool: Tool) {
  return tool.available !== false;
}

export function getToolById(id: string) {
  return tools.find((tool) => tool.id === id);
}

export function getRelatedTools(tool: Tool, size = 3) {
  return tools.filter((item) => item.categoryId === tool.categoryId && item.id !== tool.id).slice(0, size);
}

export function getToolsByCategory(categoryId: string) {
  return tools.filter((tool) => tool.categoryId === categoryId);
}
