'use client';

import { useState } from 'react';
import { MessageSquare, X, Send } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';

interface FeedbackWidgetProps {
  toolId?: string;
}

export function FeedbackWidget({ toolId }: FeedbackWidgetProps) {
  const { success, error: toastError } = useToast();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<'issue' | 'feature' | 'tool_request'>('issue');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedMsg = message.trim();
    if (!trimmedMsg) {
      toastError('Feedback message cannot be empty.');
      return;
    }

    if (trimmedMsg.length > 1000) {
      toastError('Feedback message cannot exceed 1000 characters.');
      return;
    }

    const trimmedEmail = email.trim();
    if (trimmedEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        toastError('Please enter a valid email address.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const url = typeof window !== 'undefined' ? window.location.href : '';
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, message: trimmedMsg, email: trimmedEmail, toolId, url }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        setSubmitted(true);
        success('Thank you! Your feedback has been submitted.');
        setTimeout(() => {
          setOpen(false);
          setSubmitted(false);
          setMessage('');
          setEmail('');
        }, 2000);
      } else {
        const errorMsg = data.error || 'Failed to submit feedback.';
        toastError(errorMsg);
      }
    } catch (err) {
      console.error('Failed to submit feedback:', err);
      toastError('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 font-sans">
      {open ? (
        <div className="w-80 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm">Feedback</h3>
            <button
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {submitted ? (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-900">Thank you!</p>
              <p className="mt-1 text-xs text-slate-500">Your feedback has been submitted.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">I want to...</label>
                <div className="mt-1 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-0.5">
                  {(['issue', 'feature', 'tool_request'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`rounded-md py-1 text-[11px] font-semibold capitalize transition cursor-pointer ${
                        type === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-950'
                      }`}
                    >
                      {t === 'tool_request' ? 'Request' : t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Message</label>
                <textarea
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    type === 'issue'
                      ? 'Describe the issue or error...'
                      : type === 'feature'
                      ? 'What feature would make this tool better?'
                      : 'What tool should we build next?'
                  }
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/25 hover:bg-indigo-700 transition disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Send Feedback'}
                <Send className="h-3 w-3" />
              </button>
            </form>
          )}
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 hover:scale-105 transition cursor-pointer"
          aria-label="Submit Feedback"
        >
          <MessageSquare className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
