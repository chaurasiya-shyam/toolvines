'use client';

import { useEffect, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

function unixToDate(unix: number, format: 'iso' | 'readable' | 'utc'): string {
  const d = new Date(unix * 1000);
  if (!isFinite(d.getTime())) return 'Invalid';
  if (format === 'iso') return d.toISOString();
  if (format === 'utc') return d.toUTCString();
  return d.toLocaleString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short',
  });
}

function dateToUnix(dateStr: string): number | null {
  const d = new Date(dateStr);
  if (!isFinite(d.getTime())) return null;
  return Math.floor(d.getTime() / 1000);
}

export default function UnixTimestampConverter() {
  const [epoch, setEpoch] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [format, setFormat] = useState<'iso' | 'readable' | 'utc'>('iso');
  const [liveEpoch, setLiveEpoch] = useState(() => Math.floor(Date.now() / 1000));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setLiveEpoch(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const epochNum = parseInt(epoch, 10);
  const isEpochValid = !isNaN(epochNum) && epoch.trim() !== '';
  const converted = isEpochValid ? unixToDate(epochNum, format) : null;

  const unixFromDate = dateInput ? dateToUnix(dateInput) : null;

  function copyLive() {
    navigator.clipboard.writeText(String(liveEpoch)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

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
        <div className="flex gap-2">
          <input
            id="epoch-input"
            type="number"
            value={epoch}
            onChange={(e) => setEpoch(e.target.value)}
            className="tv-input flex-1 font-mono"
            placeholder="e.g. 1718578549"
            aria-label="Unix timestamp input"
          />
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
            <p className="text-xs font-medium text-emerald-600">Unix Timestamp</p>
            <p className="mt-1 font-mono text-3xl font-black text-emerald-700">{unixFromDate}</p>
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

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
        Unix epoch = seconds since Jan 1, 1970 00:00:00 UTC. All conversions run in your browser — no data sent to any server.
      </div>
    </div>
  );
}
