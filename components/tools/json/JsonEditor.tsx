'use client';

import { useIsDark } from '@/hooks/use-is-dark';
import { useEffect, useRef, useState, useMemo, type ChangeEvent } from 'react';
import dynamic from 'next/dynamic';
import { Upload, Copy, Trash2, Check, Maximize2, Minimize2, ArrowUpDown } from 'lucide-react';
import { validateJsonInput } from '@/lib/json/validator';
import { ACE_MODE_LOADERS, type AceMode } from './ace-modes';
import { copyText } from '@/lib/clipboard';

const AceEditor = dynamic(
  async () => {
    const ace = await import('react-ace');
    await import('ace-builds/src-noconflict/mode-json');
    await import('ace-builds/src-noconflict/theme-github');
    await import('ace-builds/src-noconflict/theme-one_dark');
    await import('ace-builds/src-noconflict/ext-language_tools');
    return ace;
  },
  {
    ssr: false,
    loading: () => (
      <div className="relative h-full w-full bg-slate-50 dark:bg-slate-900">
        <textarea
          readOnly={true}
          value=""
          placeholder="Paste or type your JSON here..."
          className="h-full w-full resize-none p-4 font-mono text-xs text-slate-700 dark:text-slate-300 bg-transparent outline-none"
        />
        <div className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-md bg-white/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[10px] font-medium text-slate-600 dark:text-slate-400 shadow-xs">
          <div className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          <span>Editor readying…</span>
        </div>
      </div>
    ),
  }
);

export type JsonEditorProps = {
  value: string;
  onChange: (value: string) => void;
  /** Language mode for syntax highlighting */
  language?: AceMode;
  theme?: string;
  readOnly?: boolean;
  placeholder?: string;
  /** Called when user pastes content */
  onPaste?: (pastedValue: string) => void;
  /* Keyboard shortcut callbacks */
  onFormat?: () => void;
  onMinify?: () => void;
  onCopy?: () => void;
  onSearch?: () => void;
  onTypescript?: () => void;
  onSchema?: () => void;
  /** File upload button */
  onUpload?: (value: string) => void;
  onUploadFile?: (file: File) => void | Promise<void>;
  uploadLabel?: string;
  /** Adds indigo border/shadow to highlight this editor */
  highlighted?: boolean;
  ariaLabel: string;
  /** Expose the editor instance to the parent */
  editorInstanceRef?: React.MutableRefObject<any>;
  /** Tailwind height class(es) to override the default editor height */
  heightClassName?: string;
  /** Whether to show JSON validation error beneath the editor */
  showValidation?: boolean;
  /** Auto-grow height based on content size */
  autoGrow?: boolean;
  /** Minimum number of lines */
  minLines?: number;
};

// ─── Component ────────────────────────────────────────────────────────────────

export function JsonEditor({
  value,
  onChange,
  language = 'json',
  theme,
  readOnly,
  placeholder,
  onPaste,
  onUpload,
  onUploadFile,
  uploadLabel,
  highlighted,
  ariaLabel,
  editorInstanceRef,
  heightClassName,
  showValidation = true,
}: JsonEditorProps) {
  const dark = useIsDark();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const aceEditorRef = useRef<any>(null);
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isTallHeight, setIsTallHeight] = useState(false);

  // JSON is bundled with the editor. Other modes load on demand and show as plain text until ready.
  const [loadedMode, setLoadedMode] = useState<AceMode>('json');
  useEffect(() => {
    if (language === 'text' || language === 'json') return;
    let cancelled = false;
    // Ace must be ready first because mode files register themselves on it.
    import('react-ace')
      .then(() => ACE_MODE_LOADERS[language]())
      .then(() => {
        if (!cancelled) setLoadedMode(language);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [language]);
  const activeMode: AceMode = language === 'json' || language === loadedMode ? language : 'text';

  const isReadOnly = Boolean(readOnly);

  // Stats for header badge
  const lineCount = useMemo(() => (value ? value.split('\n').length : 0), [value]);
  const byteSize = useMemo(() => (value ? new Blob([value]).size : 0), [value]);
  const formattedSize = useMemo(() => {
    if (byteSize < 1024) return `${byteSize} B`;
    return `${(byteSize / 1024).toFixed(1)} KB`;
  }, [byteSize]);

  // Validation — only active for JSON language
  const validation = language === 'json' && showValidation ? validateJsonInput(value) : { valid: true, suggestions: [] };

  // ── Actions ────────────────────────────────────────────────────────────────

  async function handleCopy() {
    if (!value) return;
    if (!(await copyText(value))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function handleClear() {
    onChange('');
    aceEditorRef.current?.editor?.focus();
  }

  async function handleUploadChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file || (!onUpload && !onUploadFile)) return;
    if (onUploadFile) {
      await onUploadFile(file);
    } else if (onUpload) {
      const text = await file.text();
      onUpload(text);
    }
    // React clears currentTarget once the handler awaits, so use the saved element.
    input.value = '';
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const hasValidationError = showValidation && language === 'json' && !validation.valid && value?.trim();
  const defaultHeightClass = isTallHeight ? 'h-[650px]' : 'h-[460px]';
  const height = heightClassName ?? defaultHeightClass;

  const editorContent = (
    <AceEditor
      mode={activeMode}
      theme={theme ?? (dark ? 'one_dark' : 'github')}
      value={value}
      onChange={onChange}
      onPaste={onPaste}
      onLoad={(editor) => {
        aceEditorRef.current = editor;
        if (editorInstanceRef) {
          editorInstanceRef.current = editor;
        }
      }}
      name={`json-editor-${ariaLabel.replace(/\s+/g, '-')}`}
      readOnly={isReadOnly}
      placeholder={placeholder}
      width="100%"
      height="100%"
      fontSize={14}
      showPrintMargin={false}
      showGutter={true}
      highlightActiveLine={!isReadOnly}
      setOptions={{
        enableBasicAutocompletion: false,
        enableLiveAutocompletion: false,
        enableSnippets: false,
        showLineNumbers: true,
        tabSize: 2,
        useWorker: false,
        wrap: true,
        foldStyle: 'markbegin',
        displayIndentGuides: true,
        showFoldWidgets: true,
        fadeFoldWidgets: false,
        highlightSelectedWord: true,
        cursorStyle: 'smooth',
        animatedScroll: true,
      }}
      editorProps={{ $blockScrolling: true }}
      style={{
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        lineHeight: '1.6',
      }}
    />
  );

  return (
    <>
      <div
        className={[
          'flex flex-col rounded-2xl border bg-white overflow-hidden shadow-xs transition-all dark:bg-slate-900',
          highlighted ? 'border-indigo-300 ring-2 ring-indigo-100' : 'border-slate-200 dark:border-slate-800',
        ].join(' ')}
      >
        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="flex items-center gap-2 truncate">
            <p className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              {ariaLabel}
            </p>
            {value ? (
              <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 font-mono dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                {lineCount} lines · {formattedSize}
              </span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {/* Height Expand Toggle */}
            {!heightClassName && (
              <button
                type="button"
                onClick={() => setIsTallHeight((h) => !h)}
                title={isTallHeight ? 'Standard Height (460px)' : 'Expanded Height (650px)'}
                aria-label={isTallHeight ? 'Set standard editor height' : 'Set tall editor height'}
                className={`inline-flex h-7 px-2 items-center justify-center gap-1 rounded-lg border text-[10px] font-bold transition-all duration-150 ${
                  isTallHeight
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                <ArrowUpDown className="h-3 w-3" />
                <span>{isTallHeight ? 'Tall' : 'Normal'}</span>
              </button>
            )}

            {/* Maximize Fullscreen Toggle */}
            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              title="Expand to Fullscreen"
              aria-label="Expand to Fullscreen"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-all duration-150 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-indigo-400"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>

            {/* Copy */}
            {value ? (
              <button
                type="button"
                onClick={handleCopy}
                title="Copy content"
                aria-label={`Copy ${ariaLabel}`}
                className={[
                  'inline-flex h-7 w-7 items-center justify-center rounded-lg border text-slate-500 transition-all duration-150 dark:text-slate-400',
                  copied
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                    : 'border-slate-200 bg-white hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:text-indigo-400',
                ].join(' ')}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            ) : null}

            {/* Clear */}
            {!isReadOnly && value ? (
              <button
                type="button"
                onClick={handleClear}
                title="Clear content"
                aria-label={`Clear ${ariaLabel}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-all duration-150 hover:border-red-300 hover:text-red-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ) : null}

            {/* Upload */}
            {onUpload && !isReadOnly ? (
              <>
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  title={uploadLabel ?? 'Upload file'}
                  aria-label={uploadLabel ?? `Upload ${ariaLabel}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-all duration-150 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-indigo-400"
                >
                  <Upload className="h-3.5 w-3.5" />
                </button>
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept=".json,.yaml,.yml,.xml,.csv,.tsv,.xlsx,.xls,.txt,application/json,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  className="hidden"
                  onChange={handleUploadChange}
                />
              </>
            ) : null}
          </div>
        </div>

        {/* ── ACE Editor Container ────────────────────────────────────────────────── */}
        <div
          className={`${height} overflow-hidden bg-slate-50 dark:bg-slate-950/40`}
          aria-label={ariaLabel}
        >
          {editorContent}
        </div>

        {/* ── Validation Footer ─────────────────────────────────────────────────────── */}
        {hasValidationError ? (
          <div className="flex shrink-0 items-start gap-2 border-t border-red-100 bg-red-50 px-3 py-2 dark:bg-red-950/40 dark:border-red-900">
            <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-red-500 animate-pulse" />
            <p className="text-[11px] text-red-700 dark:text-red-300">
              <span className="font-semibold">Invalid JSON — </span>
              {validation.reason}
            </p>
          </div>
        ) : null}
      </div>

      {/* ── Fullscreen Overlay Modal ─────────────────────────────────────────── */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-700 bg-slate-800 px-5 py-3 rounded-t-2xl">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">{ariaLabel} (Fullscreen View)</h3>
              {value && (
                <span className="rounded-md bg-slate-700 border border-slate-600 px-2 py-0.5 text-xs font-mono text-slate-300">
                  {lineCount} lines · {formattedSize}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-600 transition cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" /> Close Fullscreen
            </button>
          </div>
          <div className="flex-1 bg-white rounded-b-2xl overflow-hidden dark:bg-slate-900">
            {editorContent}
          </div>
        </div>
      )}
    </>
  );
}
