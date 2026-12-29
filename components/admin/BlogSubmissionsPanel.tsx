'use client';

import { useCallback, useEffect, useState } from 'react';
import { renderMarkdownToHtml } from '@/lib/blog/markdown';
import type { BlogSubmissionPublicView } from '@/lib/blog/types';

const LABEL: Record<BlogSubmissionPublicView['status'], string> = {
  pending: 'Waiting for review',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  rejected: 'Rejected',
};
type Action = 'publish' | 'draft' | 'request_changes' | 'reject';

const button = 'rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer';

export function BlogSubmissionsPanel({
  onChanged,
  onEdit,
}: {
  onChanged: () => void;
  onEdit: (slug: string) => void;
}) {
  const [items, setItems] = useState<BlogSubmissionPublicView[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/blog/submissions', { credentials: 'same-origin', cache: 'no-store' });
      const data = (await res.json()) as { ok: boolean; submissions?: BlogSubmissionPublicView[]; message?: string };
      if (!data.ok) throw new Error(data.message);
      setItems(data.submissions ?? []);
    } catch {
      setMessage({ ok: false, text: 'Could not load reader articles. Please refresh the page.' });
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function review(id: number, action: Action) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/blog/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id, action, note }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string; slug?: string };
      if (!data.ok) {
        setMessage({ ok: false, text: data.message || 'Could not save your review.' });
        return;
      }
      const done: Record<Action, string> = {
        publish: `Published at /blog/${data.slug}`,
        draft: 'Moved to your drafts and opened in the editor below.',
        request_changes: 'Sent back. The writer will see your note on their private link.',
        reject: 'Article rejected.',
      };
      setMessage({ ok: true, text: done[action] });
      setOpenId(null);
      setNote('');
      await load();
      onChanged();
      if (action === 'draft' && data.slug) onEdit(data.slug);
    } catch {
      setMessage({ ok: false, text: 'Network error. Your review was not saved.' });
    } finally {
      setBusy(false);
    }
  }

  const waiting = items.filter((i) => i.status === 'pending').length;
  const shown = showDone ? items : items.filter((i) => i.status === 'pending' || i.status === 'changes_requested');

  return (
    <section
      aria-labelledby="reader-articles"
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="reader-articles" className="text-sm font-extrabold text-slate-900 dark:text-white">
          Reader articles ({waiting} waiting)
        </h2>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />
          Show reviewed
        </label>
      </div>

      {message && (
        <p role="status" className={`text-xs font-bold ${message.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
          {message.text}
        </p>
      )}
      {shown.length === 0 && <p className="text-xs text-slate-600 dark:text-slate-400">No articles to review.</p>}

      <ul className="space-y-2">
        {shown.map((item) => {
          const open = openId === item.id;
          const reviewed = item.status === 'approved';
          return (
            <li key={item.id} className="rounded-xl border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => {
                  setOpenId(open ? null : item.id);
                  setNote('');
                }}
                className="flex w-full flex-wrap items-center justify-between gap-2 p-3 text-left text-sm font-bold text-slate-900 dark:text-white cursor-pointer"
              >
                <span>{item.title}</span>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {LABEL[item.status]} · {item.authorName} · {item.createdAt.slice(0, 10)}
                </span>
              </button>
              {open && (
                <div className="space-y-4 border-t border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    <strong>{item.category}</strong>
                    {item.tags.length > 0 && ` · ${item.tags.join(', ')}`}
                    {item.email && ` · ${item.email} (private)`}
                  </p>
                  <p className="text-sm italic text-slate-700 dark:text-slate-300">{item.excerpt}</p>
                  {item.authorBio && <p className="text-xs text-slate-600 dark:text-slate-400">About the author: {item.authorBio}</p>}
                  <div
                    className="max-h-96 overflow-y-auto rounded-xl bg-slate-50 p-4 text-sm text-slate-800 dark:bg-slate-950 dark:text-slate-200"
                    tabIndex={0}
                    role="region"
                    aria-label="Article text"
                    dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(item.content) }}
                  />
                  {!reviewed && (
                    <>
                      <label className="block space-y-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                        <span>Note to the writer (needed when asking for changes)</span>
                        <textarea
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          rows={2}
                          maxLength={600}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-normal dark:border-slate-700 dark:bg-slate-950"
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={busy} onClick={() => void review(item.id, 'publish')} className={`${button} bg-emerald-700 text-white hover:bg-emerald-800`}>
                          Approve and publish
                        </button>
                        <button type="button" disabled={busy} onClick={() => void review(item.id, 'draft')} className={`${button} bg-indigo-700 text-white hover:bg-indigo-800`}>
                          Approve and edit first
                        </button>
                        <button type="button" disabled={busy || !note.trim()} onClick={() => void review(item.id, 'request_changes')} className={`${button} border border-slate-300 text-slate-800 dark:border-slate-700 dark:text-slate-100`}>
                          Ask for changes
                        </button>
                        <button type="button" disabled={busy} onClick={() => void review(item.id, 'reject')} className={`${button} border border-rose-300 text-rose-800 dark:border-rose-800 dark:text-rose-200`}>
                          Reject
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
