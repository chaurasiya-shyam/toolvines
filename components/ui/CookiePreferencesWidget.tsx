'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export function CookiePreferencesWidget() {
  const [consentStatus, setConsentStatus] = useState<'accepted' | 'declined' | 'not-set'>('not-set');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      if (typeof window !== 'undefined') {
        const consent = localStorage.getItem('tv_cookie_consent');
        if (consent === 'accepted') {
          setConsentStatus('accepted');
        } else if (consent === 'declined') {
          setConsentStatus('declined');
        } else {
          setConsentStatus('not-set');
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleAccept = () => {
    localStorage.setItem('tv_cookie_consent', 'accepted');
    setConsentStatus('accepted');
    window.dispatchEvent(new Event('cookie-consent-changed'));
  };

  const handleDecline = () => {
    localStorage.setItem('tv_cookie_consent', 'declined');
    setConsentStatus('declined');
    window.dispatchEvent(new Event('cookie-consent-changed'));
  };

  if (!isMounted) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="h-3 bg-slate-200 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-slate-200 rounded w-1/2"></div>
      </div>
    );
  }

  return (
    <div id="cookie-preferences" className="rounded-2xl border border-indigo-100 bg-indigo-50/20 p-6 dark:border-slate-800/80 dark:bg-slate-900/10">
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
        We value your privacy
      </h3>
      <p className="mt-2 text-xs leading-relaxed text-slate-650 dark:text-slate-450">
        ToolVines uses privacy-conscious cookies and analytics (Google Analytics, Clarity, Vercel) to debug UI issues, measure speed, and optimize tools.
        You can review our{' '}
        <Link
          href="/privacy"
          className="font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          Privacy Policy
        </Link>{' '}
        to see how we handle third-party APIs.
      </p>

      {/* Consent Status Indicator */}
      <div className="mt-4 flex items-center gap-2 text-xs">
        <span className="font-medium text-slate-600 dark:text-slate-400">Consent Status:</span>
        {consentStatus === 'accepted' ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/20 dark:text-emerald-450 dark:ring-emerald-500/20">
            Accept All (Analytics Enabled)
          </span>
        ) : consentStatus === 'declined' ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-950/20 dark:text-amber-450 dark:ring-amber-500/20">
            Rejected Non-Essential (Analytics Disabled)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-600/20 dark:bg-slate-850 dark:text-slate-350 dark:ring-slate-700/20">
            Not Set (Default: Disabled)
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 mt-5">
        <button
          onClick={handleDecline}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900 transition-all cursor-pointer min-h-[36px]"
        >
          Reject Non-Essential
        </button>
        <button
          onClick={handleAccept}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all cursor-pointer min-h-[36px]"
        >
          Accept All
        </button>
      </div>
    </div>
  );
}
