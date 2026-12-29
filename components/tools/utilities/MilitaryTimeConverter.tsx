'use client';

import { useState, useEffect } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

// --- Conversion helpers ---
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

// Phonetic pronunciation for military time
const HOUR_WORDS: Record<number, string> = {
  0: 'Zero', 1: 'Zero One', 2: 'Zero Two', 3: 'Zero Three', 4: 'Zero Four',
  5: 'Zero Five', 6: 'Zero Six', 7: 'Zero Seven', 8: 'Zero Eight', 9: 'Zero Niner',
  10: 'Ten', 11: 'Eleven', 12: 'Twelve', 13: 'Thirteen', 14: 'Fourteen',
  15: 'Fifteen', 16: 'Sixteen', 17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen',
  20: 'Twenty', 21: 'Twenty-One', 22: 'Twenty-Two', 23: 'Twenty-Three',
};

const MINUTE_WORDS: Record<number, string> = {
  0: 'Hundred', 5: 'Oh Five', 10: 'Ten', 15: 'Fifteen', 20: 'Twenty',
  25: 'Twenty-Five', 30: 'Thirty', 35: 'Thirty-Five', 40: 'Forty',
  45: 'Forty-Five', 50: 'Fifty', 55: 'Fifty-Five',
};

function getMilitaryPhonetic(milTime: string): string {
  const h = parseInt(milTime.slice(0, 2), 10);
  const m = parseInt(milTime.slice(2), 10);
  const hourWord = HOUR_WORDS[h] ?? `${milTime.slice(0, 2)}`;
  const minWord = MINUTE_WORDS[m] ?? milTime.slice(2);
  return `${hourWord} ${minWord} Hours`;
}

function getNowCivil(): string {
  const d = new Date();
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h < 12 ? 'AM' : 'PM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

function getNowMilitary(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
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
  const [nowCivil, setNowCivil] = useState('');
  const [nowMilitary, setNowMilitary] = useState('');

  // Live clock
  useEffect(() => {
    const tick = () => {
      setNowCivil(getNowCivil());
      setNowMilitary(getNowMilitary());
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const milResult = lastEdited === 'civil' ? civilToMilitary(civilInput) : null;
  const civilResult = lastEdited === 'mil' ? militaryToCivil(milInput) : null;

  const civilError = lastEdited === 'civil' && civilInput && !milResult;
  const milError = lastEdited === 'mil' && milInput && !civilResult;

  const phonetic = milResult
    ? getMilitaryPhonetic(milResult)
    : (lastEdited === 'mil' && milInput && civilResult)
      ? getMilitaryPhonetic(milInput.replace(':', '').padStart(4, '0'))
      : null;

  return (
    <div className="space-y-4">
      {/* Live clock banner */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-4 text-center dark:border-amber-900 dark:from-amber-950/40 dark:to-orange-950/40">
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-600 mb-1 dark:text-amber-400">Now — 12-Hour</p>
          <p className="font-mono text-2xl font-bold text-amber-700 dark:text-amber-300">{nowCivil || '—'}</p>
          <p className="text-[10px] text-amber-400 mt-1">Standard AM/PM</p>
        </div>
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-indigo-50 p-4 text-center dark:border-indigo-800 dark:from-indigo-950/40 dark:to-indigo-950/40">
          <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 mb-1 dark:text-indigo-400">Now — 24-Hour</p>
          <p className="font-mono text-2xl font-bold text-indigo-700 dark:text-indigo-300">{nowMilitary || '—'}</p>
          <p className="text-[10px] text-indigo-400 mt-1">Military Time</p>
        </div>
      </div>

      {/* Converter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-start">
          {/* 12-Hour side */}
          <div className="rounded-xl border border-slate-100 bg-gradient-to-b from-slate-50 to-white p-4 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900">
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-700 dark:text-amber-300 dark:bg-amber-950/40">12-HOUR</span>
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
              <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 dark:bg-emerald-950/40 dark:border-emerald-900">
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Military Time</p>
                <p className="mt-1 font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-300">{milResult}</p>
                {phonetic && (
                  <p className="mt-1 text-xs text-emerald-500 italic">{phonetic}</p>
                )}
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

            <button
              type="button"
              onClick={() => {
                setCivilInput(nowCivil);
                setLastEdited('civil');
              }}
              className="mt-3 text-xs font-semibold text-amber-600 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
            >
              Use current time →
            </button>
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
              className="rounded-xl border border-slate-200 bg-white p-3 text-slate-500 shadow-sm transition-all hover:border-indigo-300 hover:text-indigo-600 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-indigo-400"
              aria-label="Swap direction"
            >
              <ArrowLeftRight className="h-5 w-5" />
            </button>
          </div>

          {/* 24-Hour side */}
          <div className="rounded-xl border border-slate-100 bg-gradient-to-b from-slate-50 to-white p-4 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900">
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-lg bg-indigo-100 px-2 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 dark:bg-indigo-950/40">24-HOUR</span>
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
              <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50 p-3 dark:border-indigo-900 dark:bg-indigo-950/40">
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Standard Time</p>
                <p className="mt-1 font-mono text-3xl font-bold text-indigo-700 dark:text-indigo-300">{civilResult}</p>
                {phonetic && (
                  <p className="mt-1 text-xs text-indigo-400 italic">{phonetic}</p>
                )}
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

            <button
              type="button"
              onClick={() => {
                setMilInput(nowMilitary);
                setLastEdited('mil');
              }}
              className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              Use current time →
            </button>
          </div>
        </div>
      </div>

      {/* Quick reference */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <p className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Quick Reference</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.military}
              type="button"
              onClick={() => {
                setCivilInput(ex.civil);
                setLastEdited('civil');
              }}
              className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs transition-all hover:border-indigo-200 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-indigo-950/40"
            >
              <span className="font-mono font-semibold text-slate-600 dark:text-slate-400">{ex.civil}</span>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{ex.military}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Phonetic guide */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <p className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Phonetic Pronunciation Guide</p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 text-xs">
          {[
            ['0000', 'Zero Hundred Hours'],
            ['0600', 'Zero Six Hundred Hours'],
            ['0900', 'Zero Niner Hundred Hours'],
            ['1200', 'Twelve Hundred Hours'],
            ['1530', 'Fifteen Thirty Hours'],
            ['2000', 'Twenty Hundred Hours'],
          ].map(([mil, phonetic]) => (
            <div key={mil} className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 dark:bg-slate-950/40 dark:border-slate-800">
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{mil}</span>
              <p className="text-slate-500 mt-0.5 dark:text-slate-400">{phonetic}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
