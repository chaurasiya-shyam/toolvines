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

const isSafeUrl = (url: string, allowDataImage = false): boolean => {
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('javascript:') || trimmed.startsWith('vbscript:') || trimmed.startsWith('data:text/html')) {
    return false;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('mailto:') || trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return true;
  }
  if (allowDataImage && /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(url.trim())) {
    return true;
  }
  return false;
};

const parseMarkdownToHtml = (md: string, mode: 'clean' | 'styled' | 'preview' = 'clean'): string => {
  if (!md) return '';

  let html = md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Fenced Code blocks
  html = html.replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gim, (_, lang, code) => {
    const cleanCode = code.trim();
    if (mode === 'styled' || mode === 'preview') {
      return `<pre className="bg-slate-950 text-slate-100 p-4 rounded-2xl font-mono text-xs my-4 overflow-x-auto border border-slate-800"><code className="language-${lang || 'text'}">${cleanCode}</code></pre>`;
    }
    return `<pre><code class="language-${lang || 'text'}">${cleanCode}</code></pre>`;
  });

  // Inline Code
  html = html.replace(/`([^`]+)`/gim, (_, code) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<code className="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-mono text-xs px-1.5 py-0.5 rounded-md border border-indigo-200/50 dark:border-indigo-800/50">${code}</code>`;
    }
    return `<code>${code}</code>`;
  });

  // Blockquotes
  html = html.replace(/^\&gt;\s+(.*$)/gim, (_, quote) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<blockquote className="border-l-4 border-indigo-500 pl-4 py-1.5 my-3 italic text-slate-600 dark:text-slate-300 bg-indigo-50/40 dark:bg-indigo-950/20 rounded-r-xl">${quote}</blockquote>`;
    }
    return `<blockquote>${quote}</blockquote>`;
  });

  // Horizontal Rules
  html = html.replace(/^(?:---|[*]{3}|_{3})$/gim, () => {
    if (mode === 'styled' || mode === 'preview') {
      return `<hr className="my-6 border-t border-slate-200 dark:border-slate-800" />`;
    }
    return `<hr />`;
  });

  // Headings
  html = html.replace(/^#### (.*$)/gim, (_, text) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<h4 className="text-sm font-bold text-slate-900 dark:text-white mt-4 mb-2">${text}</h4>`;
    }
    return `<h4>${text}</h4>`;
  });

  html = html.replace(/^### (.*$)/gim, (_, text) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<h3 className="text-base font-black tracking-tight text-slate-900 dark:text-white mt-5 mb-2">${text}</h3>`;
    }
    return `<h3>${text}</h3>`;
  });

  html = html.replace(/^## (.*$)/gim, (_, text) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white mt-6 mb-2 border-b border-slate-100 dark:border-slate-800 pb-1">${text}</h2>`;
    }
    return `<h2>${text}</h2>`;
  });

  html = html.replace(/^# (.*$)/gim, (_, text) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-6 mb-3">${text}</h1>`;
    }
    return `<h1>${text}</h1>`;
  });

  // Bold & Italic & Strikethrough
  html = html.replace(/\*\*\*(.*?)\*\*\*/gim, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.*?)\*\*/gim, (_, text) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<strong className="font-extrabold text-slate-900 dark:text-slate-100">${text}</strong>`;
    }
    return `<strong>${text}</strong>`;
  });

  html = html.replace(/\*(.*?)\*/gim, (_, text) => {
    return `<em>${text}</em>`;
  });

  html = html.replace(/~~(.*?)~~/gim, (_, text) => {
    return `<del>${text}</del>`;
  });

  // Links & Images
  html = html.replace(/!\[(.*?)\]\((.*?)\)/gim, (_, alt, src) => {
    const safeSrc = isSafeUrl(src, true) ? src.replace(/"/g, '&quot;') : '#';
    const safeAlt = (alt || '').replace(/"/g, '&quot;');
    if (mode === 'styled' || mode === 'preview') {
      return `<img src="${safeSrc}" alt="${safeAlt}" className="rounded-2xl max-w-full h-auto my-4 shadow-sm border border-slate-200 dark:border-slate-800" />`;
    }
    return `<img src="${safeSrc}" alt="${safeAlt}" />`;
  });

  html = html.replace(/\[(.*?)\]\((.*?)\)/gim, (_, text, url) => {
    const safeUrl = isSafeUrl(url) ? url.replace(/"/g, '&quot;') : '#';
    if (mode === 'styled' || mode === 'preview') {
      return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 font-bold underline hover:text-indigo-700 transition">${text}</a>`;
    }
    return `<a href="${safeUrl}">${text}</a>`;
  });

  // Checkbox items
  html = html.replace(/^\s*-\s+\[x\]\s+(.*$)/gim, (_, text) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<div className="flex items-center gap-2 my-1 text-slate-700 dark:text-slate-300 text-xs"><input type="checkbox" checked disabled className="rounded accent-indigo-600" /> <span className="line-through text-slate-400">${text}</span></div>`;
    }
    return `<p><input type="checkbox" checked disabled /> ${text}</p>`;
  });

  html = html.replace(/^\s*-\s+\[ \]\s+(.*$)/gim, (_, text) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<div className="flex items-center gap-2 my-1 text-slate-700 dark:text-slate-300 text-xs"><input type="checkbox" disabled className="rounded" /> <span>${text}</span></div>`;
    }
    return `<p><input type="checkbox" disabled /> ${text}</p>`;
  });

  // Unordered Lists
  html = html.replace(/^\s*[-*]\s+(.*$)/gim, (_, text) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<li className="ml-4 list-disc text-slate-700 dark:text-slate-300 my-1 text-xs">${text}</li>`;
    }
    return `<li>${text}</li>`;
  });

  // Ordered Lists
  html = html.replace(/^\s*\d+\.\s+(.*$)/gim, (_, text) => {
    if (mode === 'styled' || mode === 'preview') {
      return `<li className="ml-4 list-decimal text-slate-700 dark:text-slate-300 my-1 text-xs">${text}</li>`;
    }
    return `<li>${text}</li>`;
  });

  // Tables simple parse
  html = html.replace(/^\|(.+)\|$/gim, (_, rowStr) => {
    const cells = rowStr.split('|').map((c: string) => c.trim());
    if (cells.every((c: string) => /^:?-+:?$/.test(c))) {
      return ''; // table header divider row
    }
    const cellTags = cells.map((c: string) => `<td class="p-2 border border-slate-200 dark:border-slate-800">${c}</td>`).join('');
    return `<tr>${cellTags}</tr>`;
  });

  html = html.replace(/(<tr>[\s\S]*?<\/tr>)/gim, '<table class="w-full my-4 border-collapse text-xs"><tbody>$1</tbody></table>');

  // Wrap non-tagged lines in paragraphs
  const lines = html.split('\n');
  const processedLines = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return '';
    if (/^<(h[1-6]|p|div|ul|ol|li|blockquote|pre|hr|table|tr|td|img)/i.test(trimmed)) {
      return line;
    }
    if (mode === 'styled' || mode === 'preview') {
      return `<p className="my-2 leading-relaxed text-slate-700 dark:text-slate-300 text-xs">${line}</p>`;
    }
    return `<p>${line}</p>`;
  });

  return processedLines.filter(Boolean).join('\n');
};

export default function MarkdownEditor() {
  const [markdownText, setMarkdownText] = useState(
    `# Welcome to Markdown Live Editor\n\nThis is a **live split-screen** Markdown editor built for ToolVines.\n\n## Features\n- **Bold**, *Italic*, and ~~Strikethrough~~ formatting\n- Dynamic [Links](https://toolvines.com)\n- \`Inline Code\` & Code Blocks\n- Bullet list items and task lists:\n  - [x] Create rich markdown editor\n  - [ ] Generate clean standard HTML\n\n> "Clean HTML output matches standard web specifications."\n\n| Feature | Status |\n| --- | --- |\n| Standard HTML | Ready |\n| Tailwind Styled | Ready |`
  );
  const [outputTab, setOutputTab] = useState<'preview' | 'clean' | 'styled'>('preview');
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewHtml = useMemo(() => parseMarkdownToHtml(markdownText, 'preview'), [markdownText]);
  const cleanHtml = useMemo(() => parseMarkdownToHtml(markdownText, 'clean'), [markdownText]);
  const styledHtml = useMemo(() => parseMarkdownToHtml(markdownText, 'styled'), [markdownText]);

  const activeHtmlOutput = useMemo(() => {
    if (outputTab === 'styled') return styledHtml;
    return cleanHtml;
  }, [outputTab, cleanHtml, styledHtml]);

  const handleCopyMd = () => {
    navigator.clipboard.writeText(markdownText);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  const handleCopyHtml = () => {
    navigator.clipboard.writeText(activeHtmlOutput);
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
              Markdown to HTML Live Studio
            </span>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Type Markdown on the left to generate clean, standard HTML code or visual preview on the right.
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
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-indigo-500" /> Markdown Input (.md)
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

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md min-h-[420px]">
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

        {/* Right Column: Rendered HTML / Code Output */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
            {/* Tab Switchers */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setOutputTab('preview')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  outputTab === 'preview'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Eye className="h-3 w-3" /> Live Preview
              </button>
              <button
                type="button"
                onClick={() => setOutputTab('clean')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  outputTab === 'clean'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Code className="h-3 w-3" /> Standard HTML
              </button>
              <button
                type="button"
                onClick={() => setOutputTab('styled')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  outputTab === 'styled'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="h-3 w-3" /> Styled HTML
              </button>
            </div>

            <button
              type="button"
              onClick={() => triggerDownload(new Blob([activeHtmlOutput], { type: 'text/html;charset=utf-8' }), 'converted-page.html')}
              disabled={!activeHtmlOutput}
              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <Download className="h-3 w-3" /> Download .html
            </button>
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-5 shadow-md min-h-[420px] max-h-[520px] overflow-y-auto">
            {outputTab === 'preview' ? (
              <div
                className="prose prose-sm dark:prose-invert max-w-none text-slate-800 dark:text-slate-200"
                dangerouslySetInnerHTML={{ __html: previewHtml || '<p className="text-slate-400">Preview will render here...</p>' }}
              />
            ) : (
              <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-all selection:bg-indigo-500 selection:text-white">
                {outputTab === 'styled' ? styledHtml : cleanHtml}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
