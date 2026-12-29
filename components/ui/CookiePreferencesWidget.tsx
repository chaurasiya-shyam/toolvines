'use client';

import { useConsent } from '@/hooks/useConsent';
import { NO_CONSENT, saveConsent, type Consent } from '@/lib/consent';

const OPTIONS: { key: keyof Consent; title: string; detail: string }[] = [
  {
    key: 'analytics',
    title: 'Analytics',
    detail: 'Google Analytics and Microsoft Clarity show us which tools people use and where they get stuck.',
  },
  {
    key: 'ads',
    title: 'Personalised ads',
    detail: 'Lets Google choose ads based on your interests. When off, you may still see ads that are not personalised.',
  },
];

export function CookiePreferencesWidget() {
  const saved = useConsent();
  const consent = saved ?? NO_CONSENT;

  return (
    <div
      id="cookie-preferences"
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">Your cookie choices</h3>
      <div className="mt-3 space-y-4">
        {OPTIONS.map(({ key, title, detail }) => (
          <label key={key} className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={consent[key]}
              disabled={saved === undefined}
              onChange={(event) => saveConsent({ ...consent, [key]: event.target.checked })}
              className="mt-1 h-5 w-5 accent-indigo-700"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
              <span className="block text-sm text-slate-600 dark:text-slate-300">{detail}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
        Changes save immediately. Storage that tools need, such as your theme and recent inputs, is always on.
      </p>
    </div>
  );
}
