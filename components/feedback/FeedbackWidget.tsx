'use client';

import { useState, useEffect } from 'react';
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
  const [attachment, setAttachment] = useState<{ data: string; name: string; type: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [prevToolId, setPrevToolId] = useState(toolId);
  const [activeToolId, setActiveToolId] = useState(toolId);

  if (toolId !== prevToolId) {
    setPrevToolId(toolId);
    setActiveToolId(toolId);
  }

  useEffect(() => {
    const handleOpenFeedback = (e: Event) => {
      const customEvent = e as CustomEvent<{ rating?: number; toolId?: string; toolName?: string }>;
      setOpen(true);
      if (customEvent.detail?.toolId) {
        setActiveToolId(customEvent.detail.toolId);
      }
      if (customEvent.detail?.rating) {
        setType('feature');
        const namePart = customEvent.detail.toolName ? ` for ${customEvent.detail.toolName}` : '';
        setMessage(`I rated this tool${namePart} ${customEvent.detail.rating}/5 stars. Here is my feedback: `);
      }
    };
    window.addEventListener('open-feedback', handleOpenFeedback);
    return () => window.removeEventListener('open-feedback', handleOpenFeedback);
  }, []);

  // Load drafts on component mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedMsg = localStorage.getItem('tv_feedback_draft_message');
      const savedEmail = localStorage.getItem('tv_feedback_draft_email');
      const savedType = localStorage.getItem('tv_feedback_draft_type');
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (savedMsg) setMessage(savedMsg);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (savedEmail) setEmail(savedEmail);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (savedType) setType(savedType as any);
    }
  }, []);

  // Auto-save message draft on change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('tv_feedback_draft_message', message);
    }
  }, [message]);

  // Auto-save email draft on change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('tv_feedback_draft_email', email);
    }
  }, [email]);

  // Auto-save type draft on change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('tv_feedback_draft_type', type);
    }
  }, [type]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toastError('Only image attachments are allowed.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      toastError('Image size cannot exceed 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setAttachment({
          data: event.target.result as string,
          name: file.name,
          type: file.type,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachment(null);
  };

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
        body: JSON.stringify({
          type,
          message: trimmedMsg,
          email: trimmedEmail,
          toolId: activeToolId,
          url,
          attachment,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        success('Thank you! Your feedback has been submitted.');
        
        // Log submission locally for user dashboard view
        const feedbackLogs = JSON.parse(localStorage.getItem('tv_feedback_submissions') || '[]');
        const newLog = {
          id: `fb-${Date.now()}`,
          type,
          message: trimmedMsg,
          email: trimmedEmail,
          toolId: activeToolId || 'Global Site',
          url,
          timestamp: new Date().toISOString(),
          hasAttachment: !!attachment,
        };
        feedbackLogs.unshift(newLog);
        localStorage.setItem('tv_feedback_submissions', JSON.stringify(feedbackLogs));

        // Clear drafts from storage
        localStorage.removeItem('tv_feedback_draft_message');
        localStorage.removeItem('tv_feedback_draft_email');
        localStorage.removeItem('tv_feedback_draft_type');

        setOpen(false);
        setMessage('');
        setEmail('');
        setAttachment(null);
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
    <div className="fixed bottom-6 right-6 z-40 font-sans animate-fade-in">
      {open ? (
        <div className="w-80 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm">Feedback</h3>
            <button
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
              aria-label="Close"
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

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Attachment (Optional, max 2MB)</label>
                {attachment ? (
                  <div className="relative mt-1 flex items-center gap-2 rounded-lg border border-slate-250 bg-slate-50 p-2">
                    <img src={attachment.data} alt="Preview" className="h-10 w-10 rounded-md object-cover border border-slate-200" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-slate-700 font-bold truncate">{attachment.name}</p>
                      <p className="text-[9px] text-slate-400">Image loaded</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveAttachment}
                      className="text-xs text-red-500 hover:text-red-700 font-bold p-1 hover:bg-red-50 rounded"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="mt-1 flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-12 border border-dashed border-slate-300 rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
                      <div className="flex flex-col items-center justify-center">
                        <span className="text-[10px] font-bold text-slate-500">Attach screenshot/image</span>
                      </div>
                      <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                    </label>
                  </div>
                )}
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
