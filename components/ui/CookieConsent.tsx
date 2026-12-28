'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useConsent } from '@/hooks/useConsent';
import { NO_CONSENT, OPEN_CONSENT_EVENT, saveConsent } from '@/lib/consent';

const BUTTON =
  'min-h-11 flex-1 rounded-xl border border-indigo-700 bg-white px-4 text-sm font-bold text-indigo-800 hover:bg-indigo-50 dark:border-indigo-400 dark:bg-slate-900 dark:text-indigo-200 dark:hover:bg-slate-800';

export function CookieConsent() {
  const consent = useConsent();
  const pathname = usePathname();
  const hindi = pathname === '/hi' || pathname?.startsWith('/hi/');
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  // The layout script hides the question when an answer is stored. Show it again if there is no valid answer.
  useEffect(() => {
    if (consent === null) delete document.documentElement.dataset.consent;
  }, [consent]);

  if (pathname?.startsWith('/admin')) return null;
  // `undefined` is the server and the first render: the question is in the HTML, so it shows straight away.
  if (consent && !reopened) return null;

  const choose = (accepted: boolean) => {
    setReopened(false);
    saveConsent(accepted ? { analytics: true, ads: true } : NO_CONSENT);
  };

  return (
    <section
      role="region"
      aria-label={hindi ? 'कुकी विकल्प' : 'Cookie choices'}
      data-tv-consent-banner={reopened ? 'open' : ''}
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-[480px] rounded-2xl border border-slate-300 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-950"
    >
      <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        {hindi ? 'क्या हम ToolVines सुधारने के लिए उपयोग के आँकड़े और व्यक्तिगत विज्ञापनों के लिए कुकी इस्तेमाल करें? सभी टूल दोनों विकल्पों में काम करते हैं।' : 'May we use analytics cookies to improve ToolVines, and cookies for personalised ads? Every tool works either way.'}{' '}
        <Link href="/cookie-policy#cookie-preferences" prefetch={false} className="font-semibold text-indigo-700 underline dark:text-indigo-300">
          {hindi ? 'अलग-अलग विकल्प चुनें (अंग्रेज़ी)' : 'Choose individually'}
        </Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => choose(false)} className={BUTTON}>
          {hindi ? 'अस्वीकार करें' : 'Reject'}
        </button>
        <button type="button" onClick={() => choose(true)} className={BUTTON}>
          {hindi ? 'स्वीकार करें' : 'Accept'}
        </button>
      </div>
    </section>
  );
}
