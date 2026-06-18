'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

interface ParsedRow {
  line: number;
  raw: string;
  unix: number | null;
  iso: string | null;
  human: string | null;
  error: string | null;
}

function parseTimestamp(raw: string): { unix: number | null; iso: string | null; human: string | null; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { unix: null, iso: null, human: null, error: 'Empty input line: Please enter a timestamp on this line.' };
  
  const n = Number(trimmed);
  if (!isNaN(n) && isFinite(n)) {
    const ms = n > 9_999_999_999 ? n : n * 1000; // auto-detect ms vs s
    const d = new Date(ms);
    if (!isFinite(d.getTime())) return { unix: null, iso: null, human: null, error: 'Date out of range: The timestamp represents a date that is too large or too small for JavaScript Date objects.' };
    return {
      unix: Math.floor(ms / 1000),
      iso: d.toISOString(),
      human: d.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' }),
      error: null,
    };
  }

  // Try to parse as Date string
  const d = new Date(trimmed);
  if (isFinite(d.getTime())) {
    return {
      unix: Math.floor(d.getTime() / 1000),
      iso: d.toISOString(),
      human: d.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' }),
      error: null,
    };
  }

  return { unix: null, iso: null, human: null, error: 'Unsupported layout: The input is not recognized as a Unix timestamp or a valid date string. Please verify formatting.' };
}

const SAMPLE = `1718578549
2026-06-18T08:38:20Z
1700000000
1609459200
1577836800
1548979200`;

export default function BatchTimestampConverter() {
  const [input, setInput] = useState('');
  const [format, setFormat] = useState<'iso' | 'human'>('iso');

  const rows = useMemo<ParsedRow[]>(() => {
    return input
      .split('\n')
      .slice(0, 100)
      .map((line, i) => ({ line: i + 1, raw: line.trim(), ...parseTimestamp(line) }));
  }, [input]);

  const validRows = rows.filter((r) => r.error === null);
  const errorRows = rows.filter((r) => r.raw && r.error !== null);

  const copyAll = validRows.map((r) => `${r.unix}\t${format === 'iso' ? r.iso : r.human}`).join('\n');

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-700">Paste Unix Timestamps</p>
            <p className="text-xs text-slate-400">One per line · up to 100 · auto-detects seconds vs milliseconds</p>
          </div>
          <div className="flex gap-2">
            {(['iso', 'human'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  format === f ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f === 'iso' ? 'ISO 8601' : 'Human'}
              </button>
            ))}
          </div>
        </div>
        <textarea
          id="batch-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={6}
          className="tv-textarea mt-3 font-mono text-sm"
          placeholder={`Paste timestamps here (one per line). Examples:\n${SAMPLE}`}
          aria-label="Paste timestamps here"
        />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
          <p className="text-2xl font-black text-slate-700">{rows.filter((r) => r.raw).length}</p>
          <p className="text-xs text-slate-500">Lines</p>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-center">
          <p className="text-2xl font-black text-emerald-700">{validRows.length}</p>
          <p className="text-xs text-emerald-600">Converted</p>
        </div>
        <div className="rounded-xl border border-rose-100 bg-rose-50 p-3 text-center">
          <p className="text-2xl font-black text-rose-600">{errorRows.length}</p>
          <p className="text-xs text-rose-500">Errors</p>
        </div>
      </div>

      {/* Results table */}
      {validRows.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">Results ({validRows.length})</p>
            <CopyBtn value={copyAll} />
          </div>
          <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-100">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-slate-500">#</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-500">Unix</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-500">{format === 'iso' ? 'ISO 8601' : 'Human Readable'}</th>
                </tr>
              </thead>
              <tbody>
                {validRows.map((row) => (
                  <tr key={row.line} className="border-t border-slate-50 hover:bg-slate-50">
                    <td className="px-3 py-2 text-slate-400">{row.line}</td>
                    <td className="px-3 py-2 font-mono text-slate-600">{row.unix}</td>
                    <td className="px-3 py-2 font-mono text-indigo-600">{format === 'iso' ? row.iso : row.human}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {errorRows.length > 0 && (
        <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
          <p className="mb-2 text-sm font-semibold text-rose-700">Parse Errors ({errorRows.length})</p>
          <div className="space-y-1">
            {errorRows.map((row) => (
              <p key={row.line} className="text-xs text-rose-600">
                Line {row.line}: <span className="font-mono">&quot;{row.raw}&quot;</span> — {row.error}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
