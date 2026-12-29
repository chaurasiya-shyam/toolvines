'use client';

import { useEffect, useState, useMemo } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import {
  detectEpochUnit,
  epochToMs,
  formatDateInZone,
  type EpochUnit,
} from '@/lib/utilities/utility-helpers';

const ALL_TZ =
  typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : [
        'UTC',
        'America/New_York',
        'America/Los_Angeles',
        'Europe/London',
        'Asia/Kolkata',
        'Asia/Tokyo',
        'Asia/Singapore',
        'Australia/Sydney',
      ];

function getRelativeTime(unixSeconds: number): string {
  const diff = unixSeconds - Math.floor(Date.now() / 1000);
  const abs = Math.abs(diff);
  const past = diff < 0;
  if (abs < 60) return past ? `${abs}s ago` : `in ${abs}s`;
  if (abs < 3600) {
    const m = Math.round(abs / 60);
    return past ? `${m} min ago` : `in ${m} min`;
  }
  if (abs < 86400) {
    const h = Math.round(abs / 3600);
    return past ? `${h} hr ago` : `in ${h} hr`;
  }
  if (abs < 2592000) {
    const d = Math.round(abs / 86400);
    return past ? `${d} days ago` : `in ${d} days`;
  }
  const mo = Math.round(abs / 2592000);
  return past ? `${mo} mo ago` : `in ${mo} mo`;
}

function dateToUnix(dateStr: string): number | null {
  const d = new Date(dateStr);
  if (!Number.isFinite(d.getTime())) return null;
  return Math.floor(d.getTime() / 1000);
}

interface RecentEntry {
  input: string;
  result: string;
  ts: number;
}

const LS_KEY = 'tv_unix_history';

function loadHistory(): RecentEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveHistory(entries: RecentEntry[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(entries.slice(0, 10)));
  } catch {
    // ignore
  }
}

export default function UnixTimestampConverter() {
  const [epoch, setEpoch] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [format, setFormat] = useState<'iso' | 'readable' | 'utc'>('iso');
  const [liveEpoch, setLiveEpoch] = useState(() => Math.floor(Date.now() / 1000));
  const [copied, setCopied] = useState(false);
  const [outputTz, setOutputTz] = useState('UTC');
  const [tzFilter, setTzFilter] = useState('');
  const [unitMode, setUnitMode] = useState<'auto' | EpochUnit>('auto');
  const [history, setHistory] = useState<RecentEntry[]>(() => loadHistory());

  useEffect(() => {
    const id = setInterval(() => setLiveEpoch(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const filteredTimezones = useMemo(() => {
    const q = tzFilter.trim().toLowerCase();
    return q ? ALL_TZ.filter((z) => z.toLowerCase().includes(q)) : ALL_TZ;
  }, [tzFilter]);

  const effectiveUnit = useMemo<EpochUnit | null>(() => {
    if (!epoch.trim()) return null;
    if (unitMode !== 'auto') return unitMode;
    return detectEpochUnit(epoch);
  }, [epoch, unitMode]);

  const parsedMs = useMemo(() => {
    if (!epoch.trim() || !effectiveUnit) return null;
    const n = Number(epoch.trim());
    if (!Number.isFinite(n)) return null;
    return epochToMs(n, effectiveUnit);
  }, [epoch, effectiveUnit]);

  const parsedDate = useMemo(() => {
    if (parsedMs === null) return null;
    const d = new Date(parsedMs);
    return Number.isFinite(d.getTime()) ? d : null;
  }, [parsedMs]);

  const epochSeconds = parsedDate ? Math.floor(parsedDate.getTime() / 1000) : null;
  const converted = parsedDate ? formatDateInZone(parsedDate, outputTz, format) : null;
  const relativeTime = epochSeconds !== null ? getRelativeTime(epochSeconds) : null;
  const unixFromDate = dateInput ? dateToUnix(dateInput) : null;

  function copyLive() {
    navigator.clipboard.writeText(String(liveEpoch)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  useEffect(() => {
    if (converted && epoch.trim()) {
      const timer = setTimeout(() => {
        const entry: RecentEntry = { input: epoch.trim(), result: converted, ts: Date.now() };
        setHistory((prev) => {
          const next = [entry, ...prev.filter((h) => h.input !== entry.input)].slice(0, 10);
          saveHistory(next);
          return next;
        });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [converted, epoch]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border border-violet-200 bg-gradient-to-r from-indigo-50 to-indigo-50 p-4 dark:border-violet-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white text-lg">
          ⏱
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-violet-500">Current Unix Epoch</p>
          <p className="font-mono text-2xl font-bold tracking-tight text-violet-700 dark:text-violet-300">{liveEpoch}</p>
        </div>
        <button
          type="button"
          onClick={copyLive}
          className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-600 shadow-sm transition-all hover:bg-violet-600 hover:text-white cursor-pointer dark:bg-slate-900 dark:border-violet-900 dark:text-violet-400"
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
        <button
          type="button"
          onClick={() => setEpoch(String(liveEpoch))}
          className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-600 shadow-sm transition-all hover:bg-violet-600 hover:text-white cursor-pointer dark:bg-slate-900 dark:border-violet-900 dark:text-violet-400"
        >
          Use ↓
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <p className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Unix Timestamp → Date</p>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {(['auto', 'seconds', 'milliseconds', 'microseconds', 'nanoseconds'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setUnitMode(m)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                unitMode === m ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {m === 'auto'
                ? 'Auto-detect'
                : m === 'seconds'
                  ? 'Seconds (s)'
                  : m === 'milliseconds'
                    ? 'Milliseconds (ms)'
                    : m === 'microseconds'
                      ? 'Microseconds (µs)'
                      : 'Nanoseconds (ns)'}
            </button>
          ))}
        </div>

        <input
          id="epoch-input"
          type="text"
          inputMode="numeric"
          value={epoch}
          onChange={(e) => setEpoch(e.target.value)}
          className="tv-input font-mono"
          placeholder="e.g. 1718578549, 1718578549000, or 1718578549000000000"
          aria-label="Unix timestamp input"
        />

        {effectiveUnit && unitMode === 'auto' && parsedDate && (
          <p className="mt-1.5 text-xs text-violet-600 font-medium dark:text-violet-400">
            Auto-detected precision: <strong>{effectiveUnit}</strong>
          </p>
        )}

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div>
            <label className="tv-label" htmlFor="tz-search-filter">Filter Timezone</label>
            <input
              id="tz-search-filter"
              type="text"
              value={tzFilter}
              onChange={(e) => setTzFilter(e.target.value)}
              placeholder="Search city or region..."
              className="tv-input text-xs"
            />
          </div>
          <div>
            <label className="tv-label" htmlFor="output-tz-select">Output Timezone ({filteredTimezones.length + 2})</label>
            <select
              id="output-tz-select"
              value={outputTz}
              onChange={(e) => setOutputTz(e.target.value)}
              className="tv-input text-xs"
            >
              <option value="UTC">UTC</option>
              <option value="local">Local (Browser)</option>
              {filteredTimezones.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          {(['iso', 'readable', 'utc'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormat(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                format === f ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {f === 'iso' ? 'ISO 8601' : f === 'readable' ? 'Human' : 'UTC'}
            </button>
          ))}
        </div>

        {converted && parsedDate && (
          <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/40">
            <p className="break-all font-mono text-sm font-semibold text-indigo-700 dark:text-indigo-300">{converted}</p>
            {relativeTime && <p className="mt-1 text-xs font-medium text-indigo-500">{relativeTime}</p>}
            <div className="mt-3"><CopyBtn value={converted} /></div>
          </div>
        )}
        {epoch.trim() && !parsedDate && (
          <div className="mt-4">
            <StatusBadge type="error">Invalid or out-of-range Unix epoch value.</StatusBadge>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <p className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Date → Unix Timestamp</p>
        <input
          id="date-to-unix-input"
          type="datetime-local"
          value={dateInput}
          onChange={(e) => setDateInput(e.target.value)}
          className="tv-input"
          aria-label="Date to convert to Unix"
        />
        {unixFromDate !== null && (
          <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4 space-y-1 dark:bg-emerald-950/40 dark:border-emerald-900">
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Unix Timestamp (seconds)</p>
            <p className="font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-300">{unixFromDate}</p>
            <p className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
              ms: {unixFromDate * 1000} · µs: {unixFromDate * 1000000}
            </p>
            <div className="pt-2"><CopyBtn value={String(unixFromDate)} /></div>
          </div>
        )}
        {dateInput && unixFromDate === null && (
          <div className="mt-4">
            <StatusBadge type="error">Invalid date format.</StatusBadge>
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Recent Conversions</p>
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                saveHistory([]);
              }}
              className="text-xs text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="space-y-1.5">
            {history.slice(0, 5).map((entry) => (
              <button
                key={entry.ts}
                type="button"
                onClick={() => setEpoch(entry.input)}
                className="w-full text-left flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs hover:border-indigo-200 hover:bg-indigo-50 transition-all cursor-pointer dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-indigo-950/40"
              >
                <span className="font-mono text-slate-600 dark:text-slate-400">{entry.input}</span>
                <span className="text-slate-400 truncate max-w-[60%] text-right">{entry.result}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
