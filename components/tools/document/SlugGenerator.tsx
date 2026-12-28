'use client';

import { useMemo, useState } from 'react';
import {
  Link as LinkIcon,
  Copy,
  Download,
  Zap,
  Check,
} from 'lucide-react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { triggerDownload } from '@/lib/tool-utils';
import { copyText } from '@/lib/clipboard';

export default function SlugGenerator() {
  const [input, setInput] = useState('');
  const [separator, setSeparator] = useState<'-' | '_' | '.'>('-');
  const [lowercase, setLowercase] = useState(true);
  const [removeNumbers, setRemoveNumbers] = useState(false);
  const [copied, setCopied] = useState(false);

  const generatedSlug = useMemo(() => {
    if (!input) return '';

    let text = input;
    if (lowercase) text = text.toLowerCase();
    if (removeNumbers) text = text.replace(/[0-9]/g, '');

    // Strip accents and special characters
    text = text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, '');

    // Replace whitespace and underscores with chosen separator
    const regex = new RegExp(`[\\s_-]+`, 'g');
    text = text.trim().replace(regex, separator);

    // Strip leading and trailing separators
    const edgeRegex = new RegExp(`^\\${separator}+|\\${separator}+$`, 'g');
    return text.replace(edgeRegex, '');
  }, [input, separator, lowercase, removeNumbers]);

  const handleCopy = async () => {
    if (!generatedSlug) return;
    if (!(await copyText(generatedSlug))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Slug Controls Bar */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <LinkIcon className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
              SEO URL Slug Options
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Customize word separators, casing, and numeric filters for clean SEO URLs.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!generatedSlug}
            className="inline-flex items-center gap-1.5 min-h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 text-xs font-extrabold shadow-sm hover:scale-105 disabled:opacity-40 transition cursor-pointer shrink-0"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied SEO Slug!' : 'Copy SEO Slug'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Separator */}
          <div className="flex items-center justify-between p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 shrink-0 mr-2">
              Separator:
            </span>
            <div className="flex gap-1">
              {[
                { id: '-', label: 'Hyphen (-)' },
                { id: '_', label: 'Underscore (_)' },
                { id: '.', label: 'Dot (.)' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSeparator(item.id as any)}
                  className={`h-8 px-2.5 rounded-xl border text-xs font-black transition cursor-pointer ${
                    separator === item.id
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.id}
                </button>
              ))}
            </div>
          </div>

          {/* Lowercase */}
          <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50 cursor-pointer hover:border-indigo-400 transition-all select-none">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
              Convert Lowercase
            </span>
            <input
              type="checkbox"
              checked={lowercase}
              onChange={(e) => setLowercase(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          {/* Strip Numbers */}
          <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50 cursor-pointer hover:border-indigo-400 transition-all select-none">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
              Strip Numbers (0-9)
            </span>
            <input
              type="checkbox"
              checked={removeNumbers}
              onChange={(e) => setRemoveNumbers(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>
        </div>
      </div>

      {/* Live Slug Preview Panel */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-indigo-50/90 via-purple-50/60 to-cyan-50/60 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-cyan-950/40 p-6 shadow-md">
        <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block mb-2">
          Generated SEO URL Slug
        </span>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/90 dark:bg-slate-900/90 p-4 rounded-2xl border border-indigo-200/60 dark:border-indigo-800/60 shadow-inner">
          <code className="text-sm font-mono font-extrabold text-indigo-950 dark:text-indigo-100 break-all">
            https://example.com/posts/<span className="text-indigo-600 dark:text-indigo-400 underline decoration-indigo-400 underline-offset-4">{generatedSlug || 'your-title-slug-here'}</span>
          </code>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!generatedSlug}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-indigo-600 text-white text-xs font-extrabold hover:bg-indigo-500 disabled:opacity-40 transition cursor-pointer shrink-0"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied!' : 'Copy Slug'}
          </button>
        </div>
      </div>

      {/* Input Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Source Title / Text Input
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInput('How to Build a High Performance Web Utility in 2026!')}
              className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              💡 Use Example
            </button>
            <button type="button" onClick={() => setInput('')} disabled={!input} className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-40 cursor-pointer">
              Clear Text
            </button>
          </div>
        </div>

        <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md focus-within:border-indigo-500 transition-all">
          <textarea
            value={input}
            onChange={(e) => setInput(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
            maxLength={TEXT_LIMITS.maxInputChars}
            rows={6}
            className="w-full resize-y bg-transparent text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
            placeholder="Type or paste post title here to convert into URL slug..."
          />
        </div>
      </div>
    </div>
  );
}
