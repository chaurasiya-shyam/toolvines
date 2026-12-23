'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { MessageSquare } from 'lucide-react';
import type { FeedbackRequest } from './FeedbackWidget';

const FeedbackWidget = dynamic(() => import('./FeedbackWidget').then((mod) => mod.FeedbackWidget), { ssr: false });

/** The round feedback button. The form itself is only downloaded once someone asks for it. */
export function FeedbackLauncher() {
  const [request, setRequest] = useState<FeedbackRequest | null>(null);

  useEffect(() => {
    if (request) return;
    const open = (event: Event) => setRequest((event as CustomEvent<FeedbackRequest>).detail ?? {});
    window.addEventListener('open-feedback', open);
    return () => window.removeEventListener('open-feedback', open);
  }, [request]);

  if (request) return <FeedbackWidget initialRequest={request} />;

  return (
    <div className="fixed bottom-6 right-6 z-40 font-sans">
      <button
        type="button"
        onClick={() => setRequest({})}
        className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xl shadow-indigo-500/35 transition-transform hover:scale-108 active:scale-95"
        aria-label="Submit Feedback"
      >
        <MessageSquare className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
