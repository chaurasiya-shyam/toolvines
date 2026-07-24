'use client';

import { useMemo, useState, useRef } from 'react';
import {
  FileText,
  Copy,
  Upload,
  Download,
  Eye,
  Code,
  Sparkles,
} from 'lucide-react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { triggerDownload } from '@/lib/tool-utils';

const parseMarkdownToHtml = (md: string): string => {
  if (!md) return '';
  let html = md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Headings
  html = html.replace(/^### (.*$)/gim, '<h3 class="text-base font-bold text-slate-900 dark:text-white mt-4 mb-2">$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2 class="text-lg font-black text-slate-900 dark:text-white mt-5 mb-2">$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1 class="text-xl font-black text-slate-900 dark:text-white mt-6 mb-3">$1</h1>');

  // Bold & Italic
  html = html.replace(/\*\*(.*?)\*\*/gim, '<strong class="font-extrabold text-indigo-600 dark:text-indigo-400">$1</strong>');
  html = html.replace(/\*(.*?)\*/gim, '<em class="italic">$1</em>');

  // Links & Images
  html = html.replace(/\[(.*?)\]\((.*?)\)/gim, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 font-bold underline">$1</a>');

  // Code blocks
  html = html.replace(/```([\s\S]*?)```/g, '<pre class="bg-slate-950 text-slate-100 p-3 rounded-xl font-mono text-xs my-3 overflow-x-auto"><code>$1</code></pre>');
  html = html.replace(/`(.*?)`/gim, '<code class="bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-mono text-xs px-1.5 py-0.5 rounded">$1</code>');

  // Lists
  html = html.replace(/^\s*-\s+(.*$)/gim, '<li class="ml-4 list-disc text-slate-700 dark:text-slate-300 my-1">$1</li>');

  // Newlines to breaks
  html = html.replace(/\n/g, '<br />');

  return html;
};

export default function MarkdownEditor() {
  const [markdownText, setMarkdownText] = useState(
    '# Welcome to Markdown Live Editor\n\nThis is a **live split-screen** Markdown editor built for ToolVines.\n\n## Features\n- **Bold** & *Italic* formatting\n- Dynamic [Links](https://toolvines.com)\n- `Inline Code` & Code Blocks\n- Bullet list items'
  );
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const htmlOutput = useMemo(() => parseMarkdownToHtml(markdownText), [markdownText]);

  const handleCopyMd = () => {
    navigator.clipboard.writeText(markdownText);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  const handleCopyHtml = () => {
    navigator.clipboard.writeText(htmlOutput);
    setCopiedHtml(true);
    setTimeout(() => setCopiedHtml(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) setMarkdownText(sanitizeUserText(text, TEXT_LIMITS.maxInputChars));
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Action Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-cyan-50/50 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-cyan-950/30 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <FileText className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="text-xs font-black text-slate-900 dark:text-white">
              Live Markdown &amp; HTML Preview Studio
            </span>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Type Markdown on the left to render HTML formatting on the right in real time.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleCopyMd}
            className="inline-flex items-center gap-1 min-h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-extrabold hover:border-indigo-400 transition cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" /> {copiedMd ? 'Copied MD!' : 'Copy .md'}
          </button>
          <button
            type="button"
            onClick={handleCopyHtml}
            className="inline-flex items-center gap-1.5 min-h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 text-xs font-extrabold shadow-sm hover:scale-105 transition cursor-pointer"
          >
            <Code className="h-3.5 w-3.5" /> {copiedHtml ? 'Copied HTML!' : 'Copy HTML'}
          </button>
        </div>
      </div>

      {/* 2-Column Split View: MD Editor vs Rendered HTML */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Column: Markdown Input */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Markdown Editor Input (.md)
            </span>
            <div className="flex items-center gap-2">
              <input ref={fileInputRef} type="file" accept=".md,.txt" onChange={handleFileUpload} className="hidden" />
              <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                <Upload className="h-3 w-3" /> Upload .md
              </button>
              <button type="button" onClick={() => setMarkdownText('')} disabled={!markdownText} className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-40 cursor-pointer">
                Clear
              </button>
            </div>
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md min-h-[400px]">
            <textarea
              value={markdownText}
              onChange={(e) => setMarkdownText(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
              maxLength={TEXT_LIMITS.maxInputChars}
              rows={16}
              className="w-full resize-y bg-transparent text-xs leading-relaxed font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              placeholder="Type markdown code here..."
            />
          </div>
        </div>

        {/* Right Column: Rendered HTML Preview */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Rendered Live Preview Output
            </span>
            <button
              type="button"
              onClick={() => triggerDownload(new Blob([htmlOutput], { type: 'text/html;charset=utf-8' }), 'rendered-page.html')}
              disabled={!htmlOutput}
              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <Download className="h-3 w-3" /> Download .html
            </button>
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-5 shadow-md min-h-[400px] overflow-y-auto">
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-slate-800 dark:text-slate-200"
              dangerouslySetInnerHTML={{ __html: htmlOutput || '<p className="text-slate-400">Preview will render here...</p>' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
