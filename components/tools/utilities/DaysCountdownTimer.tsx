'use client';

import { useEffect, useMemo, useState } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useClipboard } from '@/lib/hooks/useClipboard';

interface Remaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  pct: number;
}

function getRemaining(target: Date, now: Date): Remaining | null {
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) return null;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  const pct = Math.max(0, Math.min(100, (diff / (diff + 1)) * 100));
  return { days, hours, minutes, seconds, totalMs: diff, pct };
}

function toLocalDateValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const STROKE = 220;

export default function DaysCountdownTimer() {
  const preset = useToolPreset();
  const [targetDate, setTargetDate] = useState(() => {
    {
      const params = readToolQuery(preset);
      const urlDate = params.get('date');
      if (urlDate && /^\d{4}-\d{2}-\d{2}$/.test(urlDate)) {
        return urlDate;
      }
    }
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1, 0, 1);
    return toLocalDateValue(nextYear);
  });

  const [label, setLabel] = useState(() => {
    return readToolQuery(preset).get('label') || 'New Year';
  });

  const [now, setNow] = useState<Date | null>(() => {
    if (typeof window === 'undefined') return null;
    return new Date();
  });

  const { copied: linkCopied, copy: copyLink } = useClipboard();

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const prevDate = params.get('date');
    const prevLabel = params.get('label');
    if (prevDate !== targetDate || prevLabel !== label) {
      params.set('date', targetDate);
      if (label) params.set('label', label);
      else params.delete('label');
      const newQuery = params.toString() ? `?${params.toString()}` : '';
      window.history.replaceState(null, '', `${window.location.pathname}${newQuery}`);
    }
  }, [targetDate, label]);

  const target = targetDate ? new Date(targetDate + 'T00:00:00') : null;
  const remaining = target && now && isFinite(target.getTime()) ? getRemaining(target, now) : null;
  const isPast = target && now && target.getTime() <= now.getTime();

  const copyText = remaining
    ? `${label || 'Countdown'}: ${remaining.days}d ${remaining.hours}h ${remaining.minutes}m ${remaining.seconds}s`
    : '';

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const origin = window.location.origin;
    const pathname = window.location.pathname;
    const params = new URLSearchParams();
    params.set('date', targetDate);
    if (label) params.set('label', label);
    return `${origin}${pathname}?${params.toString()}`;
  }, [targetDate, label]);

  // SVG ring progress for days
  const daysRingPct = remaining ? Math.max(1, Math.min(100, (1 - remaining.days / 365) * 100)) : 0;
  const dashOffset = STROKE - (STROKE * daysRingPct) / 100;

  const [quickPresets] = useState(() => {
    const baseTime = Date.now();
    return [
      { label: 'Christmas', date: `${new Date(baseTime).getFullYear()}-12-25` },
      { label: 'New Year', date: `${new Date(baseTime).getFullYear() + 1}-01-01` },
      { label: '1 Month', date: toLocalDateValue(new Date(baseTime + 30 * 86400000)) },
      { label: '100 Days', date: toLocalDateValue(new Date(baseTime + 100 * 86400000)) },
    ];
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="tv-label" htmlFor="target-date">Target Date</label>
            <input
              id="target-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="tv-input"
            />
          </div>
          <div>
            <label className="tv-label" htmlFor="event-label">Event Label (optional)</label>
            <input
              id="event-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="tv-input"
              placeholder="e.g. Product Launch"
              maxLength={40}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {quickPresets.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => {
                setTargetDate(q.date);
                setLabel(q.label);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300"
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {isPast && (
        <StatusBadge type="info">That date has already passed! Choose a future date.</StatusBadge>
      )}

      {remaining && !isPast && (
        <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-indigo-50 via-indigo-50 to-indigo-50 p-6 dark:border-violet-900 dark:from-indigo-950/40 dark:via-indigo-950/40 dark:to-indigo-950/40">
          <p className="mb-6 text-center text-sm font-bold uppercase tracking-widest text-violet-500">
            {label || 'Countdown'}
          </p>

          {/* SVG ring + center days */}
          <div className="flex justify-center">
            <div className="relative">
              <svg width="200" height="200" viewBox="0 0 80 80" aria-label={`${remaining.days} days remaining`}>
                <circle cx="40" cy="40" r="35" fill="none" stroke="#e0e7ff" strokeWidth="5" />
                <circle
                  cx="40"
                  cy="40"
                  r="35"
                  fill="none"
                  stroke="url(#ring-grad)"
                  strokeWidth="5"
                  strokeDasharray={STROKE}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  transform="rotate(-90 40 40)"
                  style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                />
                <defs>
                  <linearGradient id="ring-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#1b8a68" />
                  </linearGradient>
                </defs>
                <text x="40" y="36" textAnchor="middle" fontSize="16" fontWeight="900" fill="#4c1d95">
                  {remaining.days}
                </text>
                <text x="40" y="47" textAnchor="middle" fontSize="5.5" fill="#7c3aed">
                  DAYS
                </text>
              </svg>
            </div>
          </div>

          {/* H M S */}
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[
              { v: remaining.hours, l: 'HOURS' },
              { v: remaining.minutes, l: 'MINUTES' },
              { v: remaining.seconds, l: 'SECONDS' },
            ].map((item) => (
              <div key={item.l} className="rounded-xl border border-violet-100 bg-white p-3 dark:bg-slate-900 dark:border-violet-900">
                <p className="text-3xl font-bold text-violet-700 dark:text-violet-300">{String(item.v).padStart(2, '0')}</p>
                <p className="text-[10px] font-semibold text-violet-400">{item.l}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <CopyBtn value={copyText} />
            {shareUrl && (
              <>
                <ActionBtn variant="secondary" onClick={() => copyLink(shareUrl)}>
                  {linkCopied ? 'Link Copied!' : 'Copy Shareable Link'}
                </ActionBtn>
                <span className="sr-only" role="status" aria-live="polite">
                  {linkCopied ? 'Shareable link copied to clipboard' : ''}
                </span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
