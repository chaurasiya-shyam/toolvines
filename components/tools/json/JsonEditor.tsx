'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import dynamic from 'next/dynamic';
import { Upload, Copy, Trash2, Check } from 'lucide-react';
import { validateJsonInput } from '@/lib/json/validator';

const AceEditor = dynamic(
  async () => {
    const ace = await import('react-ace');
    await import('ace-builds/src-noconflict/mode-json');
    await import('ace-builds/src-noconflict/theme-github');
    await import('ace-builds/src-noconflict/ext-language_tools');
    return ace;
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-2">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          <span className="text-xs text-slate-600">Loading editor…</span>
        </div>
      </div>
    ),
  }
);

export type JsonEditorProps = {
  value: string;
  onChange: (value: string) => void;
  /** Language mode for syntax highlighting */
  language?: string;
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
  readOnly,
  placeholder,
  onPaste,
  onUpload,
  uploadLabel,
  highlighted,
  ariaLabel,
  editorInstanceRef,
  heightClassName,
  showValidation = true,
  autoGrow = false,
  minLines = 12,
}: JsonEditorProps) {
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const aceEditorRef = useRef<any>(null);
  const [copied, setCopied] = useState(false);

  const isReadOnly = Boolean(readOnly);

  // Validation — only active for JSON language
  const validation = language === 'json' && showValidation ? validateJsonInput(value) : { valid: true, suggestions: [] };

  // ── Actions ────────────────────────────────────────────────────────────────

  function handleCopy() {
    if (!value) return;
    navigator.clipboard.writeText(value).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function handleClear() {
    onChange('');
    aceEditorRef.current?.editor?.focus();
  }

  async function handleUploadChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !onUpload) return;
    const text = await file.text();
    onUpload(text);
    event.currentTarget.value = '';
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const hasValidationError = showValidation && language === 'json' && !validation.valid && value?.trim();
  const defaultHeightClass = 'h-[350px]';
  const height = heightClassName ?? defaultHeightClass;

  return (
    <div
      className={[
        'flex flex-col rounded-2xl border bg-white overflow-hidden',
        highlighted ? 'border-indigo-300 shadow-sm shadow-indigo-100' : 'border-slate-200',
      ].join(' ')}
    >
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-3 py-2">
        <p className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-600">
          {ariaLabel}
        </p>

        <div className="flex shrink-0 items-center gap-1">
          {/* Copy */}
          {value ? (
            <button
              type="button"
              onClick={handleCopy}
              title="Copy content"
              aria-label={`Copy ${ariaLabel}`}
              className={[
                'inline-flex h-7 w-7 items-center justify-center rounded-lg border text-slate-500 transition-all duration-150 hover:scale-110',
                copied
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-600'
                  : 'border-slate-200 bg-white hover:border-indigo-300 hover:text-indigo-600',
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
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-all duration-150 hover:scale-110 hover:border-red-300 hover:text-red-500"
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
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-all duration-150 hover:scale-110 hover:border-indigo-300 hover:text-indigo-600"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
              <input
                ref={uploadInputRef}
                type="file"
                accept=".json,.yaml,.yml,.xml,.csv,.txt,application/json,text/plain"
                className="hidden"
                onChange={handleUploadChange}
              />
            </>
          ) : null}
        </div>
      </div>

      {/* ── ACE Editor ──────────────────────────────────────────────────── */}
      <div
        className={`${height} overflow-hidden bg-slate-50`}
        aria-label={ariaLabel}
      >
        <AceEditor
          mode={language}
          theme="github"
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
            useWorker: false, // Disable worker to avoid validation conflicts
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
      </div>

      {/* ── Validation ─────────────────────────────────────────────────────── */}
      {hasValidationError ? (
        <div className="flex shrink-0 items-start gap-2 border-t border-red-100 bg-red-50 px-3 py-2">
          <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
          <p className="text-[11px] text-red-700">
            <span className="font-semibold">Invalid JSON — </span>
            {validation.reason}
          </p>
        </div>
      ) : null}
    </div>
  );
}
