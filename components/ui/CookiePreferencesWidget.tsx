'use client';

import React from 'react';
import Link from 'next/link';

export function CookiePreferencesWidget() {
  return (
    <div id="cookie-preferences" className="rounded-2xl border border-indigo-100 bg-indigo-50/20 p-6 dark:border-slate-800/80 dark:bg-slate-900/10">
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
        Cookie Policy & Analytics
      </h3>
      <p className="mt-2 text-xs leading-relaxed text-slate-650 dark:text-slate-450">
        ToolVines uses standard, privacy-conscious cookies and analytics services (Google Analytics, Clarity, and Vercel Analytics) to monitor website performance, analyze tool usage, and debug technical issues. These scripts are loaded automatically to ensure optimal tool responsiveness and reliability.
      </p>
      <p className="mt-2 text-xs leading-relaxed text-slate-650 dark:text-slate-450">
        For more detailed information, please refer to our{' '}
        <Link
          href="/privacy"
          className="font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          Privacy Policy
        </Link>.
      </p>
    </div>
  );
}

