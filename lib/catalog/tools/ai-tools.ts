import type { Tool } from '@/lib/catalog/types';

export const aiTools: Tool[] = [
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
];
