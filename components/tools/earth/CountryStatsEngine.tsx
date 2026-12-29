'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { readCache, readExpiredCache, writeCache, TV_CACHE_KEYS, TV_CACHE_TTL } from '@/lib/apiCache';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CARD } from '@/components/maps/PlacePicker';
import { Choice } from '@/components/tools/shared/Controls';
import countries from './countries.json';

type Point = { value: number; year: string };
type Stats = Record<string, Point | null>;

const number = (digits = 0) => (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: digits });
const short = (n: number) => {
  for (const [size, word] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']] as const) if (n >= size) return `${(n / size).toFixed(2)} ${word}`;
  return number()(n);
};
/** World Bank series, with a label anyone can read. */
const ROWS: { id: string; label: string; show: (n: number) => string }[] = [
  { id: 'SP.POP.TOTL', label: 'People', show: short },
  { id: 'NY.GDP.MKTP.CD', label: 'Economy (GDP)', show: (n) => `$${short(n)}` },
  { id: 'NY.GDP.PCAP.CD', label: 'GDP per person', show: (n) => `$${number()(n)}` },
  { id: 'FP.CPI.TOTL.ZG', label: 'Price rise in a year', show: (n) => `${n.toFixed(1)}%` },
  { id: 'SL.UEM.TOTL.ZS', label: 'People looking for work', show: (n) => `${n.toFixed(1)}%` },
  { id: 'SP.DYN.LE00.IN', label: 'Average life span', show: (n) => `${n.toFixed(1)} years` },
  { id: 'SE.ADT.LITR.ZS', label: 'Adults who can read', show: (n) => `${n.toFixed(0)}%` },
  { id: 'IT.NET.USER.ZS', label: 'People online', show: (n) => `${n.toFixed(0)}%` },
  { id: 'SP.URB.TOTL.IN.ZS', label: 'Live in towns and cities', show: (n) => `${n.toFixed(0)}%` },
  { id: 'EN.GHG.CO2.PC.CE.AR5', label: 'CO₂ per person', show: (n) => `${n.toFixed(1)} tonnes` },
];
const POPULAR = ['IN', 'US', 'CN', 'GB', 'AE', 'JP', 'DE', 'BR'];
const byCode = new Map(countries.map((country) => [country.code, country]));
const byName = new Map(countries.map((country) => [country.name.toLowerCase(), country.code]));
const flag = (code: string) => String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));

async function loadStats(code: string): Promise<Stats> {
  const key = `${TV_CACHE_KEYS.WORLDBANK_PREFIX}v3_${code}`;
  const saved = readCache<Stats>(key, TV_CACHE_TTL.WORLDBANK);
  if (saved) return saved;
  const entries = await Promise.all(
    ROWS.map(async ({ id }): Promise<[string, Point | null] | null> => {
      try {
        const response = await fetch(`/api/worldbank?cca2=${code}&indicator=${id}`);
        if (!response.ok) return null;
        const rows = (await response.json())?.[1];
        const latest = Array.isArray(rows) ? rows.find((row: { value: number | null }) => typeof row?.value === 'number') : null;
        return [id, latest ? { value: latest.value, year: String(latest.date) } : null];
      } catch {
        return null;
      }
    }),
  );
  const answered = entries.filter((entry) => entry !== null);
  if (answered.length === 0) {
    const old = readExpiredCache<Stats>(key);
    if (old) return old;
    throw new Error('unavailable');
  }
  const stats = Object.fromEntries(answered);
  if (answered.length === ROWS.length) writeCache(key, stats);
  return stats;
}

function codeFrom(name: string | null | undefined): string | undefined {
  if (!name) return undefined;
  return byCode.has(name.toUpperCase()) ? name.toUpperCase() : byName.get(name.toLowerCase());
}

export default function CountryStatsEngine({ workflowConfig }: { workflowConfig?: ToolAssistantSuggestion | null }) {
  const preset = useToolPreset();
  const wanted = codeFrom(workflowConfig?.country) ?? codeFrom(readToolQuery(preset).get('country'));
  const [chosen, setChosen] = useState<string[] | null>(null);
  const [stats, setStats] = useState<Record<string, Stats | 'failed'>>({});
  const codes = useMemo(() => chosen ?? (wanted ? [wanted, wanted === 'US' ? 'IN' : 'US'] : ['IN', 'US']), [chosen, wanted]);

  useEffect(() => {
    let alive = true;
    for (const code of codes) {
      if (stats[code]) continue;
      loadStats(code).then((data) => alive && setStats((all) => ({ ...all, [code]: data }))).catch(() => alive && setStats((all) => ({ ...all, [code]: 'failed' })));
    }
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- answers must not restart the requests
  }, [codes]);

  const change = (index: number, code: string) => setChosen(codes.map((old, i) => (i === index ? code : old)));
  const failed = codes.some((code) => stats[code] === 'failed');

  return (
    <div className="grid min-w-0 gap-4">
      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full table-fixed text-left" style={{ minWidth: codes.length > 2 ? 560 : undefined }}>
          <caption className="sr-only">Countries side by side</caption>
          <thead>
            <tr className="align-top">
              <th scope="col" className="w-[30%] pb-3 pr-2 text-sm font-medium text-slate-500 dark:text-slate-400">Compare</th>
              {codes.map((code, index) => (
                <th key={index} scope="col" className="pb-3 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span aria-hidden className="hidden text-2xl sm:inline">{flag(code)}</span>
                    <select
                      aria-label={`Country ${index + 1}`} value={code} onChange={(event) => change(index, event.target.value)}
                      className="h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-2 text-base font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <optgroup label="Popular">{POPULAR.map((c) => <option key={c} value={c}>{byCode.get(c)?.name}</option>)}</optgroup>
                      <optgroup label="All countries">{countries.filter((c) => !POPULAR.includes(c.code)).map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</optgroup>
                    </select>
                    {codes.length > 2 ? <Choice active={false} label="Remove country" onClick={() => setChosen(codes.filter((_, i) => i !== index))} className="!px-2"><X className="h-4 w-4" /></Choice> : null}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const values = codes.map((code) => { const s = stats[code]; return s && s !== 'failed' ? s[row.id]?.value : undefined; });
              const top = Math.max(...values.map((v) => v ?? 0));
              return (
                <tr key={row.id} className="border-t border-slate-100 dark:border-slate-800">
                  <th scope="row" className="py-3 pr-2 text-sm font-medium text-slate-600 dark:text-slate-300">{row.label}</th>
                  {codes.map((code, i) => {
                    const s = stats[code];
                    const point = s && s !== 'failed' ? s[row.id] : undefined;
                    return (
                      <td key={i} className="py-3 pr-3 align-top">
                        {!s ? <span className="inline-block h-5 w-20 animate-pulse rounded bg-slate-100 dark:bg-slate-800" /> : point ? (
                          <>
                            <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{row.show(point.value)}</span>
                            <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">{point.year}</span>
                            <span aria-hidden className="mt-1.5 block h-1.5 rounded-full bg-slate-100 dark:bg-slate-800"><span className="block h-1.5 rounded-full bg-indigo-600" style={{ width: `${top > 0 ? Math.max(2, ((values[i] ?? 0) / top) * 100) : 0}%` }} /></span>
                          </>
                        ) : <span className="text-sm text-slate-400">No figure</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {([['Capital', (c) => c.capital], ['Area', (c) => `${number()(c.area)} km²`], ['Money', (c) => c.currency], ['Main languages', (c) => c.languages.join(', ')], ['Region', (c) => c.region]] as [string, (c: (typeof countries)[number]) => string][]).map(([label, read]) => (
              <tr key={label} className="border-t border-slate-100 dark:border-slate-800">
                <th scope="row" className="py-3 pr-2 text-sm font-medium text-slate-600 dark:text-slate-300">{label}</th>
                {codes.map((code, i) => <td key={i} className="break-words py-3 pr-3 text-sm text-slate-900 dark:text-slate-100">{read(byCode.get(code)!)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {codes.length < 4 ? <div><Choice active={false} onClick={() => setChosen([...codes, POPULAR.find((c) => !codes.includes(c)) ?? 'FR'])}><Plus className="h-4 w-4" />Add a country</Choice></div> : null}
      {failed ? (
        <p role="alert" className="text-sm text-amber-800 dark:text-amber-300">
          Some figures could not be loaded.{' '}
          <button type="button" className="font-semibold underline" onClick={() => { setStats((all) => Object.fromEntries(Object.entries(all).filter(([, v]) => v !== 'failed'))); setChosen([...codes]); }}>Try again</button>
        </p>
      ) : null}
      <p className="text-sm text-slate-600 dark:text-slate-300">Latest figures published by the World Bank. The small number is the year each figure is for.</p>
    </div>
  );
}
