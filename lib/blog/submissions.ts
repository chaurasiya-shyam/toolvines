import crypto from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  dynamoBatchGetItems,
  dynamoGetRateLimitCount,
  dynamoIncrBy,
  dynamoSetCache,
  isDynamoAiStateConfigured,
} from '@/lib/ai/dynamodb-store';
import { slugifyText } from '@/lib/blog/markdown';
import { BLOG_TTL_SECONDS, getBlogPostBySlug, upsertBlogPost } from '@/lib/blog/store';
import type { BlogPostRecord, BlogSubmission, BlogSubmissionPublicView } from '@/lib/blog/types';

export const SUBMISSION_LIMITS = {
  title: { min: 10, max: 140 },
  excerpt: { min: 40, max: 300 },
  content: { min: 1200, max: 40_000 },
  links: 8,
} as const;

/** Admin review list looks back over this many of the most recent submissions. */
const REVIEW_WINDOW = 200;
const SEQUENCE_KEY = 'blog:submission_seq';

const submissionKey = (id: number) => `blog:submission:${id}`;

interface LocalSubmissionState {
  seq: number;
  items: Record<string, BlogSubmission>;
}
let memory: LocalSubmissionState = { seq: 0, items: {} };

export function resetBlogSubmissionsForTests(): void {
  memory = { seq: 0, items: {} };
}

function localFile(): string | null {
  if (process.env.VITEST) return null;
  return join(tmpdir(), 'toolvines-local-blog-submissions.json');
}

function readLocal(): LocalSubmissionState {
  const file = localFile();
  if (file && existsSync(file)) {
    try {
      return JSON.parse(readFileSync(file, 'utf8')) as LocalSubmissionState;
    } catch {
      return memory;
    }
  }
  return memory;
}

function writeLocal(next: LocalSubmissionState): void {
  memory = next;
  const file = localFile();
  if (file) writeFileSync(file, JSON.stringify(next), 'utf8');
}

/** Each submission has its own row, so two people submitting at once cannot overwrite each other. */
async function persist(item: BlogSubmission): Promise<void> {
  if (isDynamoAiStateConfigured()) {
    const saved = await dynamoSetCache(submissionKey(item.id), JSON.stringify(item), BLOG_TTL_SECONDS);
    if (!saved) throw new Error('Could not save the article. Please try again.');
    return;
  }
  const state = readLocal();
  state.items[String(item.id)] = item;
  writeLocal(state);
}

async function nextId(): Promise<number> {
  if (isDynamoAiStateConfigured()) return dynamoIncrBy(SEQUENCE_KEY, 1, BLOG_TTL_SECONDS);
  const state = readLocal();
  state.seq += 1;
  writeLocal(state);
  return state.seq;
}

export async function getSubmission(id: number): Promise<BlogSubmission | null> {
  if (!Number.isInteger(id) || id < 1) return null;
  if (!isDynamoAiStateConfigured()) return readLocal().items[String(id)] ?? null;
  const key = submissionKey(id);
  const raw = (await dynamoBatchGetItems([key]))[key]?.value;
  return raw ? (JSON.parse(raw) as BlogSubmission) : null;
}

export async function listSubmissions(): Promise<BlogSubmission[]> {
  if (!isDynamoAiStateConfigured()) {
    return Object.values(readLocal().items).sort((a, b) => b.id - a.id);
  }
  const last = (await dynamoGetRateLimitCount(SEQUENCE_KEY)) ?? 0;
  const ids = Array.from({ length: Math.min(last, REVIEW_WINDOW) }, (_, i) => last - i);
  const rows = await dynamoBatchGetItems(ids.map(submissionKey));
  return ids.flatMap((id) => {
    const raw = rows[submissionKey(id)]?.value;
    return raw ? [JSON.parse(raw) as BlogSubmission] : [];
  });
}

export interface SubmissionInput {
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  content: string;
  authorName: string;
  authorBio: string;
  email: string;
  coverImageUrl: string;
}

const text = (value: unknown, max: number): string =>
  typeof value === 'string'
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u202A-\u202E\u2066-\u2069]/g, '').trim().slice(0, max)
    : '';
const singleLine = (value: unknown, max: number): string => text(value, max).replace(/\s+/g, ' ');

/** Returns cleaned fields, or a message the writer can act on. */
export function validateSubmission(
  body: Record<string, unknown>,
): { ok: true; value: SubmissionInput } | { ok: false; message: string } {
  const fail = (message: string) => ({ ok: false as const, message });
  const { title: t, excerpt: e, content: c, links } = SUBMISSION_LIMITS;

  if (typeof body.content === 'string' && body.content.length > c.max) {
    return fail(`Your article is too long. The limit is ${c.max.toLocaleString('en-US')} characters.`);
  }
  const value: SubmissionInput = {
    title: singleLine(body.title, t.max),
    excerpt: singleLine(body.excerpt, e.max),
    category: singleLine(body.category, 48) || 'Technology',
    tags: (Array.isArray(body.tags) ? body.tags : [])
      .map((tag) => singleLine(tag, 32).replace(/^#/, ''))
      .filter(Boolean)
      .slice(0, 6),
    content: text(body.content, c.max),
    authorName: singleLine(body.authorName, 60),
    authorBio: singleLine(body.authorBio, 200),
    email: singleLine(body.email, 160),
    coverImageUrl: singleLine(body.coverImageUrl, 500),
  };

  if (value.title.length < t.min) return fail(`Please write a title of at least ${t.min} characters.`);
  if (value.excerpt.length < e.min) return fail(`Please write a summary of at least ${e.min} characters.`);
  if (value.content.length < c.min) {
    return fail(`Your article is too short. Please write at least ${c.min.toLocaleString('en-US')} characters.`);
  }
  if (value.authorName.length < 2) return fail('Please enter the name to show as the author.');
  if (/https?:|www\./i.test(value.authorName + value.title)) return fail('Links are not allowed in the title or name.');
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) return fail('Please check your email address.');
  if (value.coverImageUrl && !/^https:\/\/[^\s"'<>]+$/i.test(value.coverImageUrl)) {
    return fail('The cover image must be a link that starts with https://');
  }
  if ((value.content.match(/https?:\/\//gi) ?? []).length > links) {
    return fail(`Please use no more than ${links} links.`);
  }
  if (/(.)\1{40,}/.test(value.content)) return fail('Your article has a long run of repeated characters.');
  return { ok: true, value };
}

const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

export async function createSubmission(
  value: SubmissionInput,
): Promise<{ submission: BlogSubmission; token: string }> {
  const token = crypto.randomBytes(24).toString('base64url');
  const now = new Date().toISOString();
  const submission: BlogSubmission = {
    ...value,
    id: await nextId(),
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    tokenHash: hashToken(token),
  };
  await persist(submission);
  return { submission, token };
}

/** Finds a submission from the writer's private link. The token is only ever stored as a hash. */
export async function getSubmissionForWriter(id: number, token: string): Promise<BlogSubmission | null> {
  const found = await getSubmission(id);
  if (!found || !token) return null;
  const given = Buffer.from(hashToken(token));
  const stored = Buffer.from(found.tokenHash);
  return given.length === stored.length && crypto.timingSafeEqual(given, stored) ? found : null;
}

export function toWriterView(item: BlogSubmission): BlogSubmissionPublicView {
  const { tokenHash: _tokenHash, ...view } = item;
  return view;
}

export const isEditableByWriter = (item: BlogSubmission) =>
  item.status === 'pending' || item.status === 'changes_requested';

export async function reviseSubmission(item: BlogSubmission, value: SubmissionInput): Promise<BlogSubmission> {
  if (!isEditableByWriter(item)) throw new Error('This article has been reviewed and can no longer be edited.');
  const next: BlogSubmission = { ...item, ...value, status: 'pending', updatedAt: new Date().toISOString() };
  await persist(next);
  return next;
}

async function freeSlug(title: string, id: number): Promise<string> {
  const base = slugifyText(title).slice(0, 80).replace(/-$/, '') || `guest-post-${id}`;
  return (await getBlogPostBySlug(base, { includeDrafts: true })) ? `${base}-${id}` : base;
}

export type ReviewAction = 'publish' | 'draft' | 'request_changes' | 'reject';

/** `publish` puts the article live; `draft` moves it to the editor so an admin can polish it first. */
export async function reviewSubmission(
  item: BlogSubmission,
  action: ReviewAction,
  note: string,
): Promise<{ submission: BlogSubmission; post?: BlogPostRecord }> {
  if (item.status === 'approved') throw new Error('This article is already approved.');
  const base = { ...item, reviewNote: singleLine(note, 600) || undefined, updatedAt: new Date().toISOString() };

  if (action === 'request_changes' || action === 'reject') {
    if (action === 'request_changes' && !base.reviewNote) throw new Error('Please say what the writer should change.');
    const submission: BlogSubmission = {
      ...base,
      status: action === 'reject' ? 'rejected' : 'changes_requested',
    };
    await persist(submission);
    return { submission };
  }

  const post = await upsertBlogPost({
    isNew: true,
    slug: await freeSlug(item.title, item.id),
    title: item.title,
    excerpt: item.excerpt,
    category: item.category,
    tags: item.tags,
    author: item.authorName,
    authorRole: 'Guest author',
    authorBio: item.authorBio,
    guest: true,
    contentFormat: 'markdown',
    rawContent: item.content,
    coverImageUrl: item.coverImageUrl || undefined,
    status: action === 'publish' ? 'published' : 'draft',
  });
  const submission: BlogSubmission = { ...base, status: 'approved', postSlug: post.slug };
  await persist(submission);
  return { submission, post };
}
