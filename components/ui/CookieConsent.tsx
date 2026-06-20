'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const checkConsent = () => {
      if (typeof window !== 'undefined') {
        const consent = localStorage.getItem('tv_cookie_consent');
        if (!consent) {
          // Show banner after a slight delay for better UX
          const timer = setTimeout(() => {
            setIsVisible(true);
          }, 500);
          return () => clearTimeout(timer);
        } else {
          setIsVisible(false);
        }
      }
    };
    checkConsent();
    window.addEventListener('cookie-consent-changed', checkConsent);
    return () => window.removeEventListener('cookie-consent-changed', checkConsent);
  }, []);

  const handleAccept = () => {
    localStorage.setItem('tv_cookie_consent', 'accepted');
    setIsVisible(false);
    // Dispatch a custom event to let analytics components know consent has been given
    window.dispatchEvent(new Event('cookie-consent-changed'));
  };

  const handleDecline = () => {
    localStorage.setItem('tv_cookie_consent', 'declined');
    setIsVisible(false);
    window.dispatchEvent(new Event('cookie-consent-changed'));
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="fixed bottom-6 right-6 z-50 max-w-md w-[calc(100vw-3rem)] rounded-2xl border border-slate-200/80 bg-white/80 p-6 shadow-2xl backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/80"
        >
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                We value your privacy
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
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
            </div>
            <div className="flex items-center justify-end gap-3 mt-1">
              <button
                onClick={handleDecline}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100/80 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-900/80 dark:active:bg-slate-800 transition-colors cursor-pointer min-h-[36px]"
              >
                Reject Non-Essential
              </button>
              <button
                onClick={handleAccept}
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2 text-xs font-semibold text-white shadow-md hover:from-indigo-700 hover:to-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all cursor-pointer min-h-[36px]"
              >
                Accept All
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
