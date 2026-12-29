'use client';

import { useEffect, useState } from 'react';
import { MessageSquare, Star, ThumbsDown, ThumbsUp, Send, Flag } from 'lucide-react';
import type { ToolEngagementSummary, VoteReaction } from '@/lib/engagement/types';

/** A small number says little and looks empty, so a count appears only above this. The admin page always shows all counts. */
const SHOW_COUNT_ABOVE = 10;
const shownCount = (count: number) => (count > SHOW_COUNT_ABOVE ? count : null);

interface ToolEngagementBarProps {
  toolId: string;
  toolName: string;
}

export function ToolEngagementBar({ toolId, toolName }: ToolEngagementBarProps) {
  const [summary, setSummary] = useState<ToolEngagementSummary>({
    toolId,
    likes: 0,
    dislikes: 0,
    starSum: 0,
    starCount: 0,
    avgRating: 0,
    totalComments: 0,
    comments: [],
    viewerVote: { reaction: null, stars: null },
  });
  const [hoverStar, setHoverStar] = useState<number>(0);
  const [showComments, setShowComments] = useState<boolean>(false);
  const [author, setAuthor] = useState<string>('');
  const [commentBody, setCommentBody] = useState<string>('');
  const [isVoting, setIsVoting] = useState<boolean>(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location?.protocol?.startsWith('http')) {
      return;
    }

    const controller = new AbortController();
    fetch(`/api/engagement?toolId=${encodeURIComponent(toolId)}`, {
      signal: controller.signal,
      credentials: 'same-origin',
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; summary?: ToolEngagementSummary };
        if (data?.ok && data.summary) {
          setSummary(data.summary);
        }
      })
      .catch(() => {
        // Non-blocking fallback cleanly keeps interactive controls ready
      });

    return () => controller.abort();
  }, [toolId]);

  async function submitVote(patch: { reaction?: VoteReaction; stars?: number | null }) {
    if (isVoting) return;
    setIsVoting(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/engagement/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ toolId, ...patch }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        summary?: ToolEngagementSummary;
      };
      if (!res.ok || !data.ok || !data.summary) {
        setErrorMessage(data?.message || 'Unable to save rating right now.');
        return;
      }
      setSummary(data.summary);
      setStatusMessage('Thanks for your feedback!');
    } catch {
      setErrorMessage('Network error while saving your vote.');
    } finally {
      setIsVoting(false);
    }
  }

  function handleReactionClick(target: 'like' | 'dislike') {
    const nextReaction: VoteReaction =
      summary.viewerVote.reaction === target ? null : target;
    void submitVote({ reaction: nextReaction });
  }

  function handleStarClick(stars: number) {
    const nextStars = summary.viewerVote.stars === stars ? null : stars;
    void submitVote({ stars: nextStars });
  }

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = commentBody.trim();
    if (trimmed.length < 3) {
      setErrorMessage('Please enter at least 3 characters.');
      return;
    }

    setIsSubmittingComment(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/engagement/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          toolId,
          author: author.trim() || undefined,
          body: trimmed,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        summary?: ToolEngagementSummary;
      };
      if (!res.ok || !data.ok || !data.summary) {
        setErrorMessage(data?.message || 'Unable to post comment right now.');
        return;
      }
      setSummary(data.summary);
      setCommentBody('');
      setShowComments(true);
      setStatusMessage('Thank you. Your comment will appear after we review it.');
    } catch {
      setErrorMessage('Network error while submitting your comment.');
    } finally {
      setIsSubmittingComment(false);
    }
  }

  function handleReportIssue() {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('open-feedback', {
        detail: {
          type: 'issue',
          toolId,
          toolName,
        },
      }),
    );
  }

  const likes = shownCount(summary.likes);
  const dislikes = shownCount(summary.dislikes);
  const ratings = shownCount(summary.starCount);
  const comments = shownCount(summary.totalComments);
  const activeStars = hoverStar || summary.viewerVote.stars || 0;

  return (
    <section
      aria-label={`Rate and review ${toolName}`}
      className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/80 p-4 sm:p-5 shadow-2xs space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Was this tool helpful?
          </span>

          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleReactionClick('like')}
              disabled={isVoting}
              aria-pressed={summary.viewerVote.reaction === 'like'}
              aria-label={`Yes, ${toolName} was helpful${likes ? ` (${likes})` : ''}`}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                summary.viewerVote.reaction === 'like'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-emerald-950/60'
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              <span>{likes ?? 'Yes'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleReactionClick('dislike')}
              disabled={isVoting}
              aria-pressed={summary.viewerVote.reaction === 'dislike'}
              aria-label={`No, ${toolName} was not helpful${dislikes ? ` (${dislikes})` : ''}`}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                summary.viewerVote.reaction === 'dislike'
                  ? 'border-rose-500 bg-rose-50 text-rose-700 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-300'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-rose-300 hover:bg-rose-50/40 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-rose-950/60'
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
              <span>{dislikes ?? 'No'}</span>
            </button>
          </div>

          <div
            className="flex items-center gap-1.5 pl-1 sm:border-l sm:border-slate-200 sm:dark:border-slate-800 sm:pl-3"
            onMouseLeave={() => setHoverStar(0)}
          >
            <div className="inline-flex items-center gap-0.5" role="group" aria-label={`Star rating for ${toolName}`}>
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeStars;
                return (
                  <button
                    key={star}
                    type="button"
                    disabled={isVoting}
                    onMouseEnter={() => setHoverStar(star)}
                    onClick={() => handleStarClick(star)}
                    aria-label={`Rate ${star} out of 5 stars`}
                    aria-pressed={summary.viewerVote.stars === star}
                    className="p-1 rounded-md transition cursor-pointer"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        filled
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {ratings ? `${summary.avgRating.toFixed(1)} (${ratings})` : 'Rate it'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowComments((prev) => !prev)}
            aria-expanded={showComments}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/40 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/50 transition cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{comments ? `Comments (${comments})` : 'Comments'}</span>
          </button>

          <button
            type="button"
            onClick={handleReportIssue}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Report issue</span>
          </button>
        </div>
      </div>

      {(statusMessage || errorMessage) && (
        <p
          role={errorMessage ? 'alert' : 'status'}
          className={`text-xs font-semibold ${
            errorMessage
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {errorMessage || statusMessage}
        </p>
      )}

      {showComments && (
        <div className="border-t border-slate-200/80 dark:border-slate-800 pt-4 space-y-4">
          <form onSubmit={handleCommentSubmit} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                maxLength={40}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                aria-label="Your name (optional)"
                placeholder="Name (optional)"
                className="sm:col-span-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="sm:col-span-3 flex gap-2">
                <input
                  type="text"
                  maxLength={500}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  aria-label="Share a helpful tip or feedback"
                  placeholder={`Your comment or tip`}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={isSubmittingComment}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isSubmittingComment ? 'Posting...' : 'Post'}</span>
                </button>
              </div>
            </div>
          </form>

          {summary.comments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No comments yet.
            </p>
          ) : (
            <ul className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {summary.comments.map((comment) => (
                <li
                  key={comment.id}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {comment.author}
                    </span>
                    <time
                      dateTime={comment.createdAt}
                      className="text-slate-400 dark:text-slate-500"
                    >
                      {comment.createdAt.slice(0, 10)}
                    </time>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                    {comment.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
