'use client';

import { useMemo, useState } from 'react';
import {
  FileText,
  Copy,
  Download,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { triggerDownload } from '@/lib/tool-utils';
import { copyText } from '@/lib/clipboard';

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
  'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'eu', 'fugiat', 'nulla', 'pariatur', 'excepteur',
  'sint', 'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui',
  'officia', 'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum'
];

function generateSentence(): string {
  const length = Math.floor(Math.random() * 8) + 6;
  const words: string[] = [];
  for (let i = 0; i < length; i++) {
    const word = LOREM_WORDS[Math.floor(Math.random() * LOREM_WORDS.length)];
    words.push(word);
  }
  const sentence = words.join(' ');
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + '.';
}

function generateParagraph(sentenceCount: number): string {
  const sentences: string[] = [];
  for (let i = 0; i < sentenceCount; i++) {
    sentences.push(generateSentence());
  }
  return sentences.join(' ');
}

export default function LoremIpsumGenerator() {
  const [paraCount, setParaCount] = useState(3);
  const [sentencesPerPara, setSentencesPerPara] = useState(5);
  const [wrapHtml, setWrapHtml] = useState(false);
  const [copied, setCopied] = useState(false);
  const [seed, setSeed] = useState(0);

  const outputText = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const _ = seed; // trigger refresh
    const paragraphs: string[] = [];
    for (let i = 0; i < paraCount; i++) {
      const paraText = generateParagraph(sentencesPerPara);
      paragraphs.push(wrapHtml ? `<p>${paraText}</p>` : paraText);
    }
    return paragraphs.join('\n\n');
  }, [paraCount, sentencesPerPara, wrapHtml, seed]);

  const wordCount = useMemo(() => outputText.split(/\s+/).filter(Boolean).length, [outputText]);
  const charCount = outputText.length;

  const handleCopy = async () => {
    if (!(await copyText(outputText))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Settings & Metrics Bar */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 shadow-md">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Placeholder Text Configuration
            </span>
            <div className="flex items-center gap-3 text-xs font-bold text-slate-600 dark:text-slate-400">
              <span>Words: <strong className="text-indigo-600 dark:text-indigo-400">{wordCount}</strong></span>
              <span>Chars: <strong className="text-indigo-600 dark:text-indigo-400">{charCount}</strong></span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1">
                Paragraphs: {paraCount}
              </label>
              <input aria-label="Paragraphs"
                type="range"
                min={1}
                max={15}
                value={paraCount}
                onChange={(e) => setParaCount(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div>
              <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1">
                Sentences / Para: {sentencesPerPara}
              </label>
              <input aria-label="Sentences / Para"
                type="range"
                min={2}
                max={10}
                value={sentencesPerPara}
                onChange={(e) => setSentencesPerPara(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-3 pt-4">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wrapHtml}
                  onChange={(e) => setWrapHtml(e.target.checked)}
                  className="rounded border-slate-300 accent-indigo-600"
                />
                Wrap in &lt;p&gt; HTML Tags
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Output Container */}
      <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Generated Lorem Ipsum Output
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="inline-flex items-center gap-1 min-h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:border-indigo-400 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" /> Regenerate
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 min-h-8 px-3.5 rounded-lg bg-indigo-600 text-white text-xs font-extrabold hover:bg-indigo-700 cursor-pointer"
            >
              <Copy className="h-3 w-3" /> {copied ? 'Copied!' : 'Copy Text'}
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(new Blob([outputText], { type: 'text/plain;charset=utf-8' }), 'lorem-ipsum.txt')}
              className="inline-flex items-center gap-1 min-h-8 px-3 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 text-xs font-bold hover:underline cursor-pointer"
            >
              <Download className="h-3 w-3" /> Download .txt
            </button>
          </div>
        </div>

        <textarea
          readOnly
          value={outputText}
          rows={12}
          aria-label="Generated text"
          className="w-full resize-y bg-transparent text-xs leading-relaxed font-mono text-slate-900 dark:text-slate-100 focus:outline-none"
        />
      </div>
    </div>
  );
}
