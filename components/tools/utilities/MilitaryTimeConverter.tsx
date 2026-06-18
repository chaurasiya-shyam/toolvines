'use client';

import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

function civilToMilitary(time12: string): string | null {
  const match = time12.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let [, hStr, mStr, ampm] = match;
  let h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (h < 1 || h > 12 || m < 0 || m > 59) return null;
  if (ampm.toUpperCase() === 'AM') {
    if (h === 12) h = 0;
  } else {
    if (h !== 12) h += 12;
  }
  return `${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}`;
}

function militaryToCivil(time24: string): string | null {
  const clean = time24.replace(':', '').trim();
  if (!/^\d{4}$/.test(clean)) return null;
  const h = parseInt(clean.slice(0, 2), 10);
  const m = parseInt(clean.slice(2), 10);
  if (h > 23 || m > 59) return null;
  const ampm = h < 12 ? 'AM' : 'PM';
  const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${displayH}:${String(m).padStart(2, '0')} ${ampm}`;
}

const QUICK_EXAMPLES = [
  { civil: '12:00 AM', military: '0000' },
  { civil: '6:00 AM', military: '0600' },
  { civil: '12:00 PM', military: '1200' },
  { civil: '3:30 PM', military: '1530' },
  { civil: '6:00 PM', military: '1800' },
  { civil: '11:59 PM', military: '2359' },
];

export default function MilitaryTimeConverter() {
  const [civilInput, setCivilInput] = useState('');
  const [milInput, setMilInput] = useState('');
  const [lastEdited, setLastEdited] = useState<'civil' | 'mil'>('civil');

  const milResult = lastEdited === 'civil' ? civilToMilitary(civilInput) : null;
  const civilResult = lastEdited === 'mil' ? militaryToCivil(milInput) : null;

  const civilError = lastEdited === 'civil' && civilInput && !milResult;
  const milError = lastEdited === 'mil' && milInput && !civilResult;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-start">
          {/* 12-Hour side */}
          <div className="rounded-xl border border-slate-100 bg-gradient-to-b from-slate-50 to-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-700">12-HOUR</span>
              <span className="text-xs text-slate-400">Standard AM/PM</span>
            </div>
            <input
              id="civil-input"
              type="text"
              value={civilInput}
              onChange={(e) => {
                setCivilInput(e.target.value);
                setLastEdited('civil');
              }}
              placeholder="e.g. 3:30 PM"
              className="tv-input font-mono text-lg"
              aria-label="12-hour time input"
            />
            <p className="mt-1 text-xs text-slate-400">Format: H:MM AM or H:MM PM</p>

            {lastEdited === 'civil' && milResult && (
              <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                <p className="text-xs font-medium text-emerald-600">Military Time</p>
                <p className="mt-1 font-mono text-3xl font-black text-emerald-700">{milResult}</p>
                <div className="mt-2">
                  <CopyBtn value={milResult} />
                </div>
              </div>
            )}
            {civilError && (
              <div className="mt-3">
                <StatusBadge type="error">Invalid 12-hour format: The entered value does not match the standard AM/PM pattern. Please specify hours (1-12), minutes (00-59), and AM/PM (e.g., 3:30 PM or 12:00 AM).</StatusBadge>
              </div>
            )}
          </div>

          {/* Swap */}
          <div className="flex items-center justify-center md:mt-14">
            <button
              type="button"
              onClick={() => {
                if (lastEdited === 'civil' && milResult) {
                  setMilInput(milResult);
                  setLastEdited('mil');
                } else if (lastEdited === 'mil' && civilResult) {
                  setCivilInput(civilResult);
                  setLastEdited('civil');
                }
              }}
              className="rounded-xl border border-slate-200 bg-white p-3 text-slate-500 shadow-sm transition-all hover:border-indigo-300 hover:text-indigo-600 hover:shadow-md"
              aria-label="Swap direction"
            >
              <ArrowLeftRight className="h-5 w-5" />
            </button>
          </div>

          {/* 24-Hour side */}
          <div className="rounded-xl border border-slate-100 bg-gradient-to-b from-slate-50 to-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-lg bg-indigo-100 px-2 py-1 text-xs font-bold text-indigo-700">24-HOUR</span>
              <span className="text-xs text-slate-400">Military</span>
            </div>
            <input
              id="military-input"
              type="text"
              value={milInput}
              onChange={(e) => {
                setMilInput(e.target.value);
                setLastEdited('mil');
              }}
              placeholder="e.g. 1530"
              className="tv-input font-mono text-lg"
              aria-label="24-hour military time input"
            />
            <p className="mt-1 text-xs text-slate-400">Format: HHMM (0000–2359)</p>

            {lastEdited === 'mil' && civilResult && (
              <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50 p-3">
                <p className="text-xs font-medium text-indigo-600">Standard Time</p>
                <p className="mt-1 font-mono text-3xl font-black text-indigo-700">{civilResult}</p>
                <div className="mt-2">
                  <CopyBtn value={civilResult} />
                </div>
              </div>
            )}
            {milError && (
              <div className="mt-3">
                <StatusBadge type="error">Invalid military format: The entered value is not a valid 24-hour military time. Please enter a 4-digit number between 0000 and 2359 (e.g., 1530 or 0000).</StatusBadge>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick reference */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Quick Reference</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.military}
              type="button"
              onClick={() => {
                setCivilInput(ex.civil);
                setLastEdited('civil');
              }}
              className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs transition-all hover:border-indigo-200 hover:bg-indigo-50"
            >
              <span className="font-mono font-semibold text-slate-600">{ex.civil}</span>
              <span className="font-mono font-bold text-indigo-600">{ex.military}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
