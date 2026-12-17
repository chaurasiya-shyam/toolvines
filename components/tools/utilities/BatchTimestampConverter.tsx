'use client';

import { useMemo, useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { ResponsiveTable } from '@/components/tools/shared/ResponsiveGovernance';
import { triggerDownload } from '@/lib/tool-utils';
import {
  detectEpochUnit,
  epochToMs,
  formatDateInZone,
  type EpochUnit,
} from '@/lib/utilities/utility-helpers';

const MAX_LINES = 1000;

interface ParsedRow {
  line: number;
  raw: string;
  unit: EpochUnit | 'date';
  unix: number | null;
  iso: string | null;
  human: string | null;
  error: string | null;
}

function parseBatchLine(raw: string, tz: string): Omit<ParsedRow, 'line' | 'raw'> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { unit: 'seconds', unix: null, iso: null, human: null, error: 'Empty line' };
  }

  const num = Number(trimmed);
  if (!isNaN(num) && Number.isFinite(num)) {
    const unit = detectEpochUnit(trimmed);
    const ms = epochToMs(num, unit);
    const d = new Date(ms);
    if (!Number.isFinite(d.getTime())) {
      return { unit, unix: null, iso: null, human: null, error: 'Timestamp out of JS Date bounds' };
    }
    return {
      unit,
      unix: Math.floor(ms / 1000),
      iso: formatDateInZone(d, tz, 'iso'),
      human: formatDateInZone(d, tz, 'readable'),
      error: null,
    };
  }

  const d = new Date(trimmed);
  if (Number.isFinite(d.getTime())) {
    return {
      unit: 'date',
      unix: Math.floor(d.getTime() / 1000),
      iso: formatDateInZone(d, tz, 'iso'),
      human: formatDateInZone(d, tz, 'readable'),
      error: null,
    };
  }

  return {
    unit: 'seconds',
    unix: null,
    iso: null,
    human: null,
    error: 'Unrecognized Unix epoch or ISO date string',
  };
}

const SAMPLE = `1718578549
1718578549123
1718578549123456
1718578549123456000
2026-06-18T08:38:20Z
1609459200`;

const COMMON_TZS = [
  'UTC',
  'local',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

export default function BatchTimestampConverter() {
  const [input, setInput] = useState('');
  const [format, setFormat] = useState<'iso' | 'human'>('iso');
  const [tz, setTz] = useState('UTC');
  const fileRef = useRef<HTMLInputElement>(null);

  const rawLines = useMemo(() => input.split(/\r?\n/), [input]);
  const truncatedCount = Math.max(0, rawLines.length - MAX_LINES);

  const rows = useMemo<ParsedRow[]>(() => {
    return rawLines.slice(0, MAX_LINES).map((line, i) => ({
      line: i + 1,
      raw: line.trim(),
      ...parseBatchLine(line, tz),
    }));
  }, [rawLines, tz]);

  const validRows = rows.filter((r) => r.error === null);
  const errorRows = rows.filter((r) => r.raw && r.error !== null);

  const copyAll = validRows
    .map((r) => `${r.unix}\t${format === 'iso' ? r.iso : r.human}`)
    .join('\n');

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setInput(await f.text());
    e.target.value = '';
  };

  const downloadCsv = () => {
    if (validRows.length === 0) return;
    const header = 'line,raw,detected_unit,unix_seconds,iso,human';
    const body = validRows.map(
      (r) =>
        `${r.line},"${r.raw.replace(/"/g, '""')}",${r.unit},${r.unix},"${r.iso}","${(r.human || '').replace(/"/g, '""')}"`
    );
    triggerDownload(new Blob([[header, ...body].join('\n')], { type: 'text/csv;charset=utf-8' }), 'batch-timestamps.csv');
  };

  const downloadJson = () => {
    if (validRows.length === 0) return;
    triggerDownload(
      new Blob([JSON.stringify(validRows, null, 2)], { type: 'application/json;charset=utf-8' }),
      'batch-timestamps.json'
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-700">Batch Timestamps (s, ms, µs, ns, or ISO)</p>
            <p className="text-xs text-slate-400">One per line · up to {MAX_LINES} lines · auto-detects precision</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="batch-tz" className="sr-only">Target Timezone</label>
            <select
              id="batch-tz"
              value={tz}
              onChange={(e) => setTz(e.target.value)}
              className="tv-input py-1 px-2 text-xs w-36"
            >
              {COMMON_TZS.map((z) => (
                <option key={z} value={z}>{z === 'local' ? 'Local (Browser)' : z}</option>
              ))}
            </select>
            {(['iso', 'human'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  format === f ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f === 'iso' ? 'ISO 8601' : 'Human'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept=".txt,.csv,.log" onChange={handleUpload} className="hidden" id="batch-ts-upload" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" /> Import File
          </button>
          <button
            type="button"
            onClick={() => setInput(SAMPLE)}
            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
          >
            Load Sample
          </button>
          {input && (
            <button
              type="button"
              onClick={() => setInput('')}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        <textarea
          id="batch-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={6}
          className="tv-textarea font-mono text-sm"
          placeholder={`Paste timestamps here (one per line). Examples:\n${SAMPLE}`}
          aria-label="Paste timestamps here"
        />

        {truncatedCount > 0 && (
          <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
            Showing first {MAX_LINES} lines ({truncatedCount} trailing lines truncated).
          </p>
        )}
      </div>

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

      {validRows.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-700">Results ({validRows.length})</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadCsv}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={downloadJson}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> JSON
              </button>
              <CopyBtn value={copyAll} />
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-100">
            <ResponsiveTable
              headers={['#', 'Unit', 'Unix (s)', format === 'iso' ? `ISO (${tz})` : `Human (${tz})`]}
              rows={validRows.map((row) => [
                <span key="line" className="text-slate-400">{row.line}</span>,
                <span key="unit" className="text-[11px] font-semibold text-slate-500">{row.unit}</span>,
                <span key="unix" className="font-mono text-slate-700">{row.unix}</span>,
                <span key="human" className="font-mono text-indigo-600">{format === 'iso' ? row.iso : row.human}</span>,
              ])}
            />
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
