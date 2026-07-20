'use client';

import { useEffect, useState, useMemo } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

const ALL_TZ = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [
  'UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London',
  'Asia/Kolkata', 'Asia/Tokyo', 'Asia/Singapore', 'Australia/Sydney',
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

function autoDetectMs(raw: string): { value: number; isMs: boolean } | null {
  const n = parseFloat(raw.trim());
  if (isNaN(n)) return null;
  // If value > 1e11 (year 5138 in seconds is about 1e11), treat as milliseconds
  const isMs = n > 1e11;
  return { value: isMs ? Math.floor(n / 1000) : Math.floor(n), isMs };
}

function unixToDate(unix: number, format: 'iso' | 'readable' | 'utc', tz: string): string {
  const d = new Date(unix * 1000);
  if (!isFinite(d.getTime())) return 'Invalid';
  if (format === 'iso') {
    if (tz === 'UTC') return d.toISOString();
    try {
      const parts = new Intl.DateTimeFormat('sv-SE', {
        timeZone: tz,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
      }).format(d);
      return parts.replace(' ', 'T');
    } catch {
      return d.toISOString();
    }
  }
  if (format === 'utc') return d.toUTCString();
  return d.toLocaleString('en-US', {
    timeZone: tz === 'UTC' ? 'UTC' : tz,
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short',
  });
}

function dateToUnix(dateStr: string): number | null {
  const d = new Date(dateStr);
  if (!isFinite(d.getTime())) return null;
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
  localStorage.setItem(LS_KEY, JSON.stringify(entries.slice(0, 10)));
}

export default function UnixTimestampConverter() {
  const [epoch, setEpoch] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [format, setFormat] = useState<'iso' | 'readable' | 'utc'>('iso');
  const [liveEpoch, setLiveEpoch] = useState(() => Math.floor(Date.now() / 1000));
  const [copied, setCopied] = useState(false);
  const [outputTz, setOutputTz] = useState('UTC');
  const [unitMode, setUnitMode] = useState<'auto' | 'seconds' | 'ms'>('auto');
  const [history, setHistory] = useState<RecentEntry[]>(() => loadHistory());

  useEffect(() => {
    const id = setInterval(() => setLiveEpoch(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const detected = useMemo(() => {
    if (!epoch.trim()) return null;
    return autoDetectMs(epoch);
  }, [epoch]);

  const epochSeconds = useMemo(() => {
    if (!detected) return null;
    if (unitMode === 'auto') return detected.value;
    if (unitMode === 'ms') {
      const n = parseFloat(epoch);
      return isNaN(n) ? null : Math.floor(n / 1000);
    }
    const n = parseFloat(epoch);
    return isNaN(n) ? null : Math.floor(n);
  }, [epoch, detected, unitMode]);

  const isEpochValid = epochSeconds !== null && isFinite(epochSeconds);
  const converted = isEpochValid ? unixToDate(epochSeconds!, format, outputTz) : null;
  const relativeTime = isEpochValid ? getRelativeTime(epochSeconds!) : null;

  const unixFromDate = dateInput ? dateToUnix(dateInput) : null;

  function copyLive() {
    navigator.clipboard.writeText(String(liveEpoch)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  function addToHistory(input: string, result: string) {
    const entry: RecentEntry = { input, result, ts: Date.now() };
    const next = [entry, ...history.filter(h => h.input !== input)].slice(0, 10);
    setHistory(next);
    saveHistory(next);
  }

  function handleConvert() {
    if (converted && epoch) {
      addToHistory(epoch, converted);
    }
  }

  // Auto-add to history when converting
  useEffect(() => {
    if (converted && epoch) {
      const timer = setTimeout(() => {
        addToHistory(epoch, converted);
      }, 500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [converted]);


  return (
    <div className="space-y-4">
      {/* Live epoch ticker */}
      <div className="flex items-center gap-3 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 to-indigo-50 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white text-lg">
          ⏱
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-violet-500">Current Unix Epoch</p>
          <p className="font-mono text-2xl font-black tracking-tight text-violet-700">{liveEpoch}</p>
        </div>
        <button
          type="button"
          onClick={copyLive}
          className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-600 shadow-sm transition-all hover:bg-violet-600 hover:text-white"
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
        <span className="sr-only" role="status" aria-live="polite">
          {copied ? 'Current Unix epoch copied to clipboard' : ''}
        </span>
        <button
          type="button"
          onClick={() => setEpoch(String(liveEpoch))}
          className="rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-600 shadow-sm transition-all hover:bg-violet-600 hover:text-white"
        >
          Use ↓
        </button>
      </div>

      {/* Unix → Date */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">🔢 Unix Timestamp → Date</p>

        {/* Unit mode toggle */}
        <div className="mb-3 flex gap-1.5">
          {(['auto', 'seconds', 'ms'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setUnitMode(m)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                unitMode === m ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m === 'auto' ? '⚡ Auto-detect' : m === 'seconds' ? 'Seconds (s)' : 'Milliseconds (ms)'}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            id="epoch-input"
            type="number"
            value={epoch}
            onChange={(e) => setEpoch(e.target.value)}
            className="tv-input flex-1 font-mono"
            placeholder="e.g. 1718578549 or 1718578549000"
            aria-label="Unix timestamp input"
          />
        </div>

        {detected && unitMode === 'auto' && (
          <p className="mt-1.5 text-xs text-violet-600 font-medium">
            🔍 Auto-detected as: {detected.isMs ? 'milliseconds' : 'seconds'}
          </p>
        )}

        {/* Output TZ picker */}
        <div className="mt-3">
          <label className="tv-label" htmlFor="output-tz-select">Output Timezone</label>
          <select
            id="output-tz-select"
            value={outputTz}
            onChange={(e) => setOutputTz(e.target.value)}
            className="tv-input"
          >
            <option value="UTC">UTC</option>
            <option value="local">Local (Browser)</option>
            {ALL_TZ.slice(0, 80).map(tz => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>

        <div className="mt-2 flex gap-2">
          {(['iso', 'readable', 'utc'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormat(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                format === f ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f === 'iso' ? 'ISO 8601' : f === 'readable' ? 'Human' : 'UTC'}
            </button>
          ))}
        </div>

        {converted && isEpochValid && (
          <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
            <p className="break-all font-mono text-sm font-semibold text-indigo-700">{converted}</p>
            {relativeTime && (
              <p className="mt-1 text-xs font-medium text-indigo-400">🕐 {relativeTime}</p>
            )}
            <div className="mt-3">
              <CopyBtn value={converted} />
            </div>
          </div>
        )}
        {epoch && !isEpochValid && (
          <div className="mt-4">
            <StatusBadge type="error">Invalid timestamp: The value entered is not a valid integer. Please enter a valid non-negative integer representing seconds since the epoch (e.g., 1718578549).</StatusBadge>
          </div>
        )}
      </div>

      {/* Date → Unix */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">📅 Date → Unix Timestamp</p>
        <input
          id="date-to-unix-input"
          type="datetime-local"
          value={dateInput}
          onChange={(e) => setDateInput(e.target.value)}
          className="tv-input"
          aria-label="Date to convert to Unix"
        />
        {unixFromDate !== null && (
          <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-xs font-medium text-emerald-600">Unix Timestamp (seconds)</p>
            <p className="mt-1 font-mono text-3xl font-black text-emerald-700">{unixFromDate}</p>
            <p className="mt-1 font-mono text-sm text-emerald-500">
              Milliseconds: {unixFromDate * 1000}
            </p>
            <div className="mt-3">
              <CopyBtn value={String(unixFromDate)} />
            </div>
          </div>
        )}
        {dateInput && unixFromDate === null && (
          <div className="mt-4">
            <StatusBadge type="error">Invalid date layout: The entered value is not a recognizable date and time. Please check the format or use the built-in calendar selector to input a valid date.</StatusBadge>
          </div>
        )}
      </div>

      {/* Recent conversions history */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-slate-700">🕐 Recent Conversions</p>
            <button
              type="button"
              onClick={() => { setHistory([]); saveHistory([]); }}
              className="text-xs text-slate-400 hover:text-red-500 transition-colors"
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
                className="w-full text-left flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs hover:border-indigo-200 hover:bg-indigo-50 transition-all"
              >
                <span className="font-mono text-slate-600">{entry.input}</span>
                <span className="text-slate-400 truncate max-w-[60%] text-right">{entry.result}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
        Unix epoch = seconds since Jan 1, 1970 00:00:00 UTC. All conversions run in your browser — no data sent to any server.
      </div>
    </div>
  );
}
