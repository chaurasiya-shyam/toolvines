'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { renderMarkdownToHtml } from '@/lib/blog/markdown';
import type { BlogSubmissionPublicView } from '@/lib/blog/types';

const DRAFT_KEY = 'tv_blog_draft_v1';
const MIN_CONTENT = 1200;
const CATEGORIES = [
  'Technology',
  'AI & Cloud',
  'Developer Engineering',
  'Privacy & Security',
  'SEO & Growth',
  'Design & UX',
  'PDF & Document Tools',
  'Finance & Calculators',
];
const EMPTY = {
  title: '',
  excerpt: '',
  category: 'Technology',
  tags: '',
  content: '',
  authorName: '',
  authorBio: '',
  email: '',
  coverImageUrl: '',
};
type Fields = typeof EMPTY;

const STATUS: Record<BlogSubmissionPublicView['status'], { label: string; help: string }> = {
  pending: { label: 'Waiting for review', help: 'You can still edit your article until we review it.' },
  changes_requested: { label: 'Changes requested', help: 'Please update your article below and send it again.' },
  approved: { label: 'Approved', help: 'Thank you! Your article has been accepted.' },
  rejected: { label: 'Not accepted', help: 'We will not be publishing this article.' },
};

const fieldClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

function readLink(): { id: number; token: string } | null {
  // The part after # is never sent to the server, so the private token stays out of logs.
  const match = window.location.hash.match(/^#article=(\d+)\.([\w-]+)$/);
  return match ? { id: Number(match[1]), token: match[2] } : null;
}

async function post(path: string, body: unknown) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });
  return (await res.json()) as {
    ok: boolean;
    message?: string;
    token?: string;
    submission?: BlogSubmissionPublicView;
  };
}

export function WriteForUs() {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [link, setLink] = useState<{ id: number; token: string } | null>(null);
  const [saved, setSaved] = useState<BlogSubmissionPublicView | null>(null);
  const [preview, setPreview] = useState(false);
  const [accept, setAccept] = useState(false);
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  function show(item: BlogSubmissionPublicView) {
    setSaved(item);
    setFields({ ...EMPTY, ...item, tags: item.tags.join(', ') });
  }

  useEffect(() => {
    let active = true;
    const load = async () => {
      const found = readLink();
      if (!found) {
        try {
          const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null') as Partial<Fields> | null;
          if (draft && active) setFields({ ...EMPTY, ...draft });
        } catch {
          // Storage is blocked or damaged: start with an empty form
        }
        return;
      }
      const data = await post('/api/blog/submissions/status', found).catch(() => null);
      if (!active) return;
      if (data?.ok && data.submission) {
        setLink(found);
        show(data.submission);
      } else {
        setMessage({ ok: false, text: data?.message || 'Could not load your article. Please try again.' });
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  function update(name: keyof Fields, value: string) {
    const next = { ...fields, [name]: value };
    setFields(next);
    if (link) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // The draft simply is not kept on this device
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const data = await post('/api/blog/submissions', {
        ...fields,
        tags: fields.tags.split(',').map((t) => t.trim()).filter(Boolean),
        acceptTerms: accept,
        website,
        ...(link ?? {}),
      });
      if (!data.ok || !data.submission) {
        setMessage({ ok: false, text: data.message || 'Could not send your article. Please try again.' });
        return;
      }
      if (data.token) {
        const created = { id: data.submission.id, token: data.token };
        setLink(created);
        window.history.replaceState(null, '', `#article=${created.id}.${created.token}`);
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          // Nothing to clear
        }
      }
      show(data.submission);
      setMessage({ ok: true, text: 'Your article has been sent for review.' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setMessage({ ok: false, text: 'You seem to be offline. Your text is safe here; please try again.' });
    } finally {
      setBusy(false);
    }
  }

  const previewHtml = useMemo(() => (preview ? renderMarkdownToHtml(fields.content) : ''), [preview, fields.content]);
  const locked = saved?.status === 'approved' || saved?.status === 'rejected';
  const remaining = MIN_CONTENT - fields.content.trim().length;

  const input = (name: keyof Fields, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block space-y-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
      <span>{label}</span>
      <input
        {...extra}
        name={name}
        value={fields[name]}
        onChange={(e) => update(name, e.target.value)}
        className={fieldClass}
      />
    </label>
  );

  return (
    <div className="space-y-6">
      {message && (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={`rounded-xl border p-4 text-sm font-semibold ${
            message.ok
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100'
              : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100'
          }`}
        >
          {message.text}
        </p>
      )}

      {saved && link && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-bold text-slate-900 dark:text-white">Status: {STATUS[saved.status].label}</h2>
          <p className="text-slate-600 dark:text-slate-300">{STATUS[saved.status].help}</p>
          {saved.reviewNote && (
            <p className="rounded-lg bg-slate-100 p-3 text-slate-800 dark:bg-slate-800 dark:text-slate-100">
              <strong>Note from the editor:</strong> {saved.reviewNote}
            </p>
          )}
          {saved.status === 'approved' && saved.postSlug && (
            <Link href={`/blog/${saved.postSlug}`} prefetch={false} className="font-bold text-indigo-700 underline dark:text-indigo-300">
              See it on the blog (it may still be in final editing)
            </Link>
          )}
          <p className="text-slate-600 dark:text-slate-300">
            Save your private link. It is the only way back to this article, and anyone who has it can edit the article.
          </p>
          <button
            type="button"
            onClick={() =>
              navigator.clipboard.writeText(window.location.href).then(
                () => setCopied(true),
                () => setMessage({ ok: false, text: 'Could not copy. Please copy the address from your browser bar.' }),
              )
            }
            className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            {copied ? 'Copied' : 'Copy private link'}
          </button>
        </section>
      )}

      {!locked && (
        <form onSubmit={(e) => void submit(e)} className="space-y-5">
          {input('title', 'Title', { required: true, minLength: 10, maxLength: 140 })}
          {input('excerpt', 'Summary (shown on the blog page and in search results)', {
            required: true,
            minLength: 40,
            maxLength: 300,
          })}
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <span>Category</span>
              <select value={fields.category} onChange={(e) => update('category', e.target.value)} className={fieldClass}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            {input('tags', 'Tags, separated by commas (optional)', { maxLength: 200 })}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="article-content" className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Article
              </label>
              <button
                type="button"
                aria-pressed={preview}
                onClick={() => setPreview((v) => !v)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-800 dark:border-slate-700 dark:text-slate-100"
              >
                {preview ? 'Back to writing' : 'Preview'}
              </button>
            </div>
            {preview ? (
              <div
                className="min-h-80 rounded-xl border border-slate-300 bg-white p-5 text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                dangerouslySetInnerHTML={{ __html: previewHtml || '<p>Nothing to preview yet.</p>' }}
              />
            ) : (
              <textarea
                id="article-content"
                required
                value={fields.content}
                onChange={(e) => update('content', e.target.value)}
                rows={18}
                maxLength={40_000}
                aria-describedby="article-help"
                className={`${fieldClass} font-mono leading-relaxed`}
              />
            )}
            <p id="article-help" className="text-xs text-slate-600 dark:text-slate-400">
              Use ## for headings, ** for bold, - for lists and [text](https://link) for links.{' '}
              {remaining > 0
                ? `${remaining.toLocaleString('en-US')} more characters needed.`
                : `${fields.content.trim().split(/\s+/).length.toLocaleString('en-US')} words.`}
            </p>
          </div>

          {input('coverImageUrl', 'Cover image link (optional)', { type: 'url', placeholder: 'https://', maxLength: 500 })}
          <div className="grid gap-5 sm:grid-cols-2">
            {input('authorName', 'Your name (shown on the article)', { required: true, minLength: 2, maxLength: 60, autoComplete: 'name' })}
            {input('email', 'Email (optional, never published)', { type: 'email', maxLength: 160, autoComplete: 'email' })}
          </div>
          {input('authorBio', 'About you, in one or two sentences (optional)', { maxLength: 200 })}

          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>

          <label className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" required checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-0.5 h-5 w-5" />
            <span>
              This is my own original work, and ToolVines may edit and publish it. I have read the{' '}
              <Link href="/terms" className="font-semibold text-indigo-700 underline dark:text-indigo-300">
                terms
              </Link>{' '}
              and{' '}
              <Link href="/privacy" className="font-semibold text-indigo-700 underline dark:text-indigo-300">
                privacy policy
              </Link>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-indigo-700 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-60"
          >
            {busy ? 'Sending…' : link ? 'Send updated article' : 'Send for review'}
          </button>
        </form>
      )}
    </div>
  );
}
