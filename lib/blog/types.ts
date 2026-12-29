export type BlogPostStatus = 'published' | 'draft';
export type BlogContentFormat = 'html' | 'markdown';
export type BookAccentColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'violet';

export interface NeelStackBook {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  description: string;
  buyUrl: string;
  sampleUrl?: string;
  ctaLabel: string;
  priceLabel?: string;
  badge?: string;
  coverImageUrl?: string;
  accentColor: BookAccentColor;
  active: boolean;
  featuredGlobally: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface BlogHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface BlogPostSummary {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  publishedIso: string;
  updatedAt: string;
  author: string;
  authorRole?: string;
  authorBio?: string;
  /** Written by a visitor: links are marked nofollow and the author is not shown as staff. */
  guest?: boolean;
  /** When the post first went live; unset while it has only ever been a draft. */
  firstPublishedAt?: string;
  readTime: string;
  category: string;
  tags: string[];
  coverImageUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  status: BlogPostStatus;
  featured: boolean;
  featuredBookIds: string[];
  relatedToolIds: string[];
  isSeed: boolean;
  isOverridden?: boolean;
}

export interface BlogPostRecord extends BlogPostSummary {
  contentFormat: BlogContentFormat;
  rawContent: string;
  content: string; // Sanitized & rendered HTML ready for display
  headings?: BlogHeading[];
}

export type BlogSubmissionStatus = 'pending' | 'changes_requested' | 'approved' | 'rejected';

export interface BlogSubmission {
  id: number;
  status: BlogSubmissionStatus;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  content: string; // Markdown only
  authorName: string;
  authorBio: string;
  /** Private: shown to admins and to the writer, never published. */
  email: string;
  coverImageUrl: string;
  reviewNote?: string;
  postSlug?: string;
  createdAt: string;
  updatedAt: string;
  tokenHash: string;
}

export type BlogSubmissionPublicView = Omit<BlogSubmission, 'tokenHash'>;
