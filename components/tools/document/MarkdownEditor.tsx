'use client';

import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bold,
  Code2,
  Download,
  Eye,
  FileCode,
  FileText,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List,
  ListChecks,
  Quote,
  RotateCcw,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { sanitizeHtml } from '@/lib/sanitize-client';
import { triggerDownload } from '@/lib/tool-utils';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import {
  analyzeMarkdownMetrics,
  htmlToMarkdown,
  markdownToHtml,
  wrapFullHtmlDocument,
} from '@/lib/document/markdown-html-converter';

type ConverterMode = 'md-to-html' | 'html-to-md';
type OutputTab = 'preview' | 'code';

const SAMPLE_MARKDOWN = `# ToolVines Release Notes & Architecture

Convert **GitHub-Flavored Markdown** into clean semantic HTML or edit rich documentation with live preview.

## Core Highlights

- [x] Zero-server browser conversion with XSS sanitization
- [x] Full GFM tables, fenced syntax blocks, and task checklists
- [ ] Export standalone HTML5 or clean Markdown files

### Performance Benchmark

| Engine | Cold Start | Memory Footprint | Fidelity |
| :--- | :---: | ---: | :--- |
| Native AST | 1.2 ms | 420 KB | 100% |
| Regex Legacy | 9.4 ms | 1.8 MB | Partial |

\`\`\`typescript
export function greet(product: string): string {
  return \`Hello from \${product}!\`;
}
\`\`\`

> Tip: Switch between **Markdown → HTML** and **HTML → Markdown** anytime using the direction toggle above.
`;

const SAMPLE_HTML = `<article>
  <h1>HTML to Markdown</h1>
  <p>Convert <strong>semantic HTML</strong> articles, CMS exports, tables, and documentation directly into clean <em>GitHub-Flavored Markdown</em>.</p>
  <h2>Key Capabilities</h2>
  <ul>
    <li>Preserves nested lists, headings (<code>h1</code>–<code>h6</code>), and inline code</li>
    <li>Converts multi-column <strong>HTML tables</strong> with header alignments</li>
    <li>Safely strips executable <code>&lt;script&gt;</code> and <code>&lt;style&gt;</code> tags</li>
  </ul>
  <table>
    <thead>
      <tr>
        <th align="left">Element</th>
        <th align="center">Markdown Output</th>
        <th align="right">Status</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Headings &amp; Links</td>
        <td align="center">ATX + Inline</td>
        <td align="right">Supported</td>
      </tr>
      <tr>
        <td>Code Fences</td>
        <td align="center">Fenced Language</td>
        <td align="right">Supported</td>
      </tr>
    </tbody>
  </table>
  <blockquote>Blockquotes, images, and multi-paragraph HTML transform cleanly without leftover tags.</blockquote>
  <pre><code class="language-json">{ "tool": "html-to-markdown", "fidelity": "high" }</code></pre>
</article>`;

export default function MarkdownEditor({ tool }: Partial<ToolRendererProps> = {}) {
  const initialMode: ConverterMode =
    tool?.id === 'html-to-markdown' ? 'html-to-md' : 'md-to-html';
  const initialTab: OutputTab =
    tool?.id === 'markdown-to-html' || tool?.id === 'html-to-markdown' ? 'code' : 'preview';

  const [mode, setMode] = useState<ConverterMode>(initialMode);
  const [sourceText, setSourceText] = useState<string>(
    initialMode === 'html-to-md' ? SAMPLE_HTML : SAMPLE_MARKDOWN
  );
  const [outputTab, setOutputTab] = useState<OutputTab>(initialTab);
  const [wrapHtmlDoc, setWrapHtmlDoc] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const convertedOutput = useMemo(() => {
    if (!sourceText.trim()) return '';
    if (mode === 'html-to-md') {
      return htmlToMarkdown(sourceText);
    }
    const fragment = markdownToHtml(sourceText);
    return wrapHtmlDoc ? wrapFullHtmlDocument(fragment, tool?.name || 'Markdown Export') : fragment;
  }, [mode, sourceText, wrapHtmlDoc, tool?.name]);

  const sanitizedPreviewHtml = useMemo(() => {
    if (mode === 'md-to-html') {
      return sanitizeHtml(markdownToHtml(sourceText).replace(/<input type="checkbox"/g, '<input aria-label="Task" type="checkbox"'));
    }
    return sanitizeHtml(sourceText);
  }, [mode, sourceText]);

  const metrics = useMemo(() => {
    const mdTarget = mode === 'md-to-html' ? sourceText : convertedOutput;
    return analyzeMarkdownMetrics(mdTarget);
  }, [mode, sourceText, convertedOutput]);

  const handleSwapDirection = () => {
    const nextMode: ConverterMode = mode === 'md-to-html' ? 'html-to-md' : 'md-to-html';
    const nextInput =
      nextMode === 'html-to-md'
        ? markdownToHtml(sourceText) || SAMPLE_HTML
        : htmlToMarkdown(sourceText) || SAMPLE_MARKDOWN;
    setMode(nextMode);
    setSourceText(nextInput);
    setStatusMsg(
      nextMode === 'html-to-md' ? 'Switched to HTML → Markdown' : 'Switched to Markdown → HTML'
    );
  };

  const insertSnippet = (before: string, after = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) {
      setSourceText((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart ?? sourceText.length;
    const end = el.selectionEnd ?? sourceText.length;
    const selected = sourceText.slice(start, end) || placeholder;
    const next = `${sourceText.slice(0, start)}${before}${selected}${after}${sourceText.slice(end)}`;
    setSourceText(sanitizeUserText(next, TEXT_LIMITS.maxInputChars));
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setStatusMsg('File exceeds 2 MB limit.');
      return;
    }
    const text = await file.text();
    const isHtmlFile = /\.html?$/i.test(file.name);
    if (isHtmlFile && mode !== 'html-to-md') {
      setMode('html-to-md');
    } else if (!isHtmlFile && /\.(md|markdown)$/i.test(file.name) && mode !== 'md-to-html') {
      setMode('md-to-html');
    }
    setSourceText(sanitizeUserText(text, TEXT_LIMITS.maxInputChars));
    setStatusMsg(`Loaded ${file.name}`);
    e.target.value = '';
  };

  const handleDownloadOutput = () => {
    if (!convertedOutput) return;
    if (mode === 'html-to-md') {
      triggerDownload(
        new Blob([convertedOutput], { type: 'text/markdown;charset=utf-8' }),
        'converted.md'
      );
    } else {
      triggerDownload(
        new Blob([convertedOutput], { type: 'text/html;charset=utf-8' }),
        'converted.html'
      );
    }
  };

  const handleDownloadSource = () => {
    if (!sourceText) return;
    if (mode === 'html-to-md') {
      triggerDownload(
        new Blob([sourceText], { type: 'text/html;charset=utf-8' }),
        'source.html'
      );
    } else {
      triggerDownload(
        new Blob([sourceText], { type: 'text/markdown;charset=utf-8' }),
        'document.md'
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode Switcher & Global Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Conversion direction">
          <button
            type="button"
            onClick={() => {
              if (mode !== 'md-to-html') handleSwapDirection();
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              mode === 'md-to-html'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Markdown → HTML
          </button>
          <button
            type="button"
            onClick={() => {
              if (mode !== 'html-to-md') handleSwapDirection();
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              mode === 'html-to-md'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            HTML → Markdown
          </button>
          <button
            type="button"
            onClick={handleSwapDirection}
            title="Swap direction using current output"
            aria-label="Swap conversion direction"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Swap
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.html,.htm,.txt"
            onChange={handleFileUpload}
            className="hidden"
            id="md-html-file-upload"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import File
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceText(mode === 'html-to-md' ? SAMPLE_HTML : SAMPLE_MARKDOWN);
              setStatusMsg('Restored sample document');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sample
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceText('');
              setStatusMsg('Cleared editor');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/50 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50 text-xs text-indigo-800 dark:text-indigo-200">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="font-bold hover:underline cursor-pointer"
            aria-label="Dismiss status message"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Input Editor Card */}
        <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
            <label
              htmlFor="md-html-source-input"
              className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5"
            >
              {mode === 'html-to-md' ? (
                <>
                  <FileCode className="w-3.5 h-3.5 text-amber-500" />
                  HTML Input
                </>
              ) : (
                <>
                  <FileText className="w-3.5 h-3.5 text-indigo-500" />
                  Markdown Input
                </>
              )}
            </label>

            {/* Quick formatting snippet bar */}
            <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Formatting snippets">
              {mode === 'md-to-html' ? (
                <>
                  <button
                    type="button"
                    aria-label="Insert H1 heading"
                    onClick={() => insertSnippet('# ', '', 'Heading')}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Heading 1"
                  >
                    <Heading1 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Insert H2 heading"
                    onClick={() => insertSnippet('## ', '', 'Section')}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Heading 2"
                  >
                    <Heading2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Insert bold"
                    onClick={() => insertSnippet('**', '**', 'bold')}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Bold"
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Insert italic"
                    onClick={() => insertSnippet('*', '*', 'italic')}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Italic"
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Insert code block"
                    onClick={() => insertSnippet('\n```ts\n', '\n```\n', 'const x = 1;')}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Fenced Code Block"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Insert quote"
                    onClick={() => insertSnippet('> ', '', 'Quote')}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Blockquote"
                  >
                    <Quote className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Insert bullet list"
                    onClick={() => insertSnippet('- ', '', 'List item')}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Bullet List"
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Insert checklist"
                    onClick={() => insertSnippet('- [ ] ', '', 'Task')}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Task List"
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Insert link"
                    onClick={() => insertSnippet('[', '](https://toolvines.com)', 'Link Label')}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Link"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Insert table"
                    onClick={() =>
                      insertSnippet(
                        '\n| Feature | Value |\n| :--- | :--- |\n| Speed | Fast |\n',
                        '',
                        ''
                      )
                    }
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Markdown Table"
                  >
                    <Table2 className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => insertSnippet('<h2>', '</h2>', 'Section Heading')}
                    className="px-2 py-1 rounded text-[11px] font-bold hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    &lt;h2&gt;
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('<p>', '</p>', 'Paragraph text')}
                    className="px-2 py-1 rounded text-[11px] font-bold hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    &lt;p&gt;
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('<strong>', '</strong>', 'bold')}
                    className="px-2 py-1 rounded text-[11px] font-bold hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    &lt;strong&gt;
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('<ul>\n  <li>', '</li>\n</ul>', 'Item')}
                    className="px-2 py-1 rounded text-[11px] font-bold hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    &lt;ul&gt;
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertSnippet('<a href="https://toolvines.com">', '</a>', 'Anchor text')
                    }
                    className="px-2 py-1 rounded text-[11px] font-bold hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    &lt;a&gt;
                  </button>
                </>
              )}
            </div>
          </div>

          <textarea
            ref={textareaRef}
            id="md-html-source-input"
            value={sourceText}
            onChange={(e) => setSourceText(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
            spellCheck={false}
            placeholder={
              mode === 'html-to-md'
                ? 'Paste HTML markup here...'
                : 'Write Markdown or paste formatted text here...'
            }
            className="w-full min-h-[380px] flex-1 p-4 font-mono text-xs sm:text-sm leading-relaxed bg-transparent text-slate-900 dark:text-slate-100 resize-y focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs text-slate-500 dark:text-slate-400">
            <span>{sourceText.length.toLocaleString('en-US')} source chars</span>
            <button
              type="button"
              onClick={handleDownloadSource}
              className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300 hover:text-indigo-600 cursor-pointer dark:hover:text-indigo-400"
            >
              <Download className="w-3 h-3" />
              Save {mode === 'html-to-md' ? '.html' : '.md'}
            </button>
          </div>
        </div>

        {/* Output / Preview Card */}
        <div className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Output view mode">
              <button
                type="button"
                role="tab"
                aria-selected={outputTab === 'code'}
                onClick={() => setOutputTab('code')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  outputTab === 'code'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                {mode === 'html-to-md' ? 'Markdown Output' : 'HTML Output'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={outputTab === 'preview'}
                onClick={() => setOutputTab('preview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  outputTab === 'preview'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Live Preview
              </button>
            </div>

            {mode === 'md-to-html' && (
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wrapHtmlDoc}
                  onChange={(e) => setWrapHtmlDoc(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700"
                />
                Full HTML5 Page
              </label>
            )}
          </div>

          {outputTab === 'code' ? (
            <textarea
              aria-label={mode === 'html-to-md' ? 'Converted Markdown output' : 'Converted HTML output'}
              readOnly
              value={convertedOutput}
              spellCheck={false}
              className="w-full min-h-[380px] flex-1 p-4 font-mono text-xs sm:text-sm leading-relaxed bg-slate-50/40 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 resize-y focus:outline-none"
            />
          ) : (
            <div
              tabIndex={0} role="region" aria-label="Preview" className="min-h-[380px] max-h-[520px] flex-1 overflow-y-auto p-5 prose prose-sm sm:prose-base dark:prose-invert max-w-none
                prose-headings:font-semibold prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:rounded-xl
                prose-table:border-collapse prose-th:border prose-th:border-slate-300 dark:prose-th:border-slate-700 prose-th:px-3 prose-th:py-1.5 prose-th:bg-slate-100 dark:prose-th:bg-slate-800
                prose-td:border prose-td:border-slate-300 dark:prose-td:border-slate-700 prose-td:px-3 prose-td:py-1.5
                prose-blockquote:border-l-4 prose-blockquote:border-indigo-500 prose-blockquote:pl-4 prose-blockquote:italic"
              dangerouslySetInnerHTML={{ __html: sanitizedPreviewHtml }}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
            <CopyBtn value={convertedOutput} />
            <button
              type="button"
              onClick={handleDownloadOutput}
              disabled={!convertedOutput}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download {mode === 'html-to-md' ? '.md' : '.html'}
            </button>
          </div>
        </div>
      </div>

      {/* Document Telemetry Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge type="info">{metrics.words.toLocaleString('en-US')} words</StatusBadge>
        <StatusBadge type="info">{metrics.lines.toLocaleString('en-US')} lines</StatusBadge>
        <StatusBadge type="info">~{metrics.readingTimeMinutes} min read</StatusBadge>
        <StatusBadge type="info">{metrics.headings} headings</StatusBadge>
        <StatusBadge type="info">{metrics.codeBlocks} code blocks</StatusBadge>
        <StatusBadge type="info">{metrics.tables} tables</StatusBadge>
      </div>
    </div>
  );
}
