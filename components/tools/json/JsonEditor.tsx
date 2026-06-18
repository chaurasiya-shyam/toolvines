'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import dynamic from 'next/dynamic';
import type { editor } from 'monaco-editor';

const Editor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-50 text-sm text-slate-500 font-medium">
      Loading editor...
    </div>
  ),
});
import { Upload } from 'lucide-react';
import { validateJsonInput } from '@/lib/json/validator';

type JsonEditorProps = {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  onFormat?: () => void;
  onMinify?: () => void;
  onCopy?: () => void;
  onSearch?: () => void;
  onTypescript?: () => void;
  onSchema?: () => void;
  onUpload?: (value: string) => void;
  uploadLabel?: string;
  highlighted?: boolean;
  ariaLabel: string;
  editorInstanceRef?: React.MutableRefObject<any>;
};

function useEditorTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const listener = (event: MediaQueryListEvent) => setDark(event.matches);
    media.addEventListener('change', listener);

    return () => {
      media.removeEventListener('change', listener);
    };
  }, []);

  return dark ? 'vs-dark' : 'vs';
}

export function JsonEditor({
  value,
  onChange,
  readOnly,
  placeholder,
  onFormat,
  onMinify,
  onCopy,
  onSearch,
  onTypescript,
  onSchema,
  onUpload,
  uploadLabel,
  highlighted,
  ariaLabel,
  editorInstanceRef,
}: JsonEditorProps) {
  const theme = useEditorTheme();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const validation = useMemo(() => validateJsonInput(value), [value]);
  const isReadOnly = Boolean(readOnly);
  const [monacoReady, setMonacoReady] = useState(false);
  const [fallbackEditor, setFallbackEditor] = useState(false);

  useEffect(() => {
    if (monacoReady) {
      return;
    }

    const timer = window.setTimeout(() => {
      setFallbackEditor(true);
    }, 1400);

    return () => {
      window.clearTimeout(timer);
    };
  }, [monacoReady]);

  async function handleUploadChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !onUpload) {
      return;
    }

    const text = await file.text();
    onUpload(text);

    // Reset file input so the same file can be selected again.
    event.currentTarget.value = '';
  }

  function onMount(instance: editor.IStandaloneCodeEditor, monacoInstance: typeof import('monaco-editor')) {
    setMonacoReady(true);
    setFallbackEditor(false);
    if (editorInstanceRef) {
      editorInstanceRef.current = instance;
    }
    instance.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.Enter, () => onFormat?.());
    instance.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyMod.Shift | monacoInstance.KeyCode.KeyM, () => onMinify?.());
    instance.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyMod.Shift | monacoInstance.KeyCode.KeyC, () => onCopy?.());
    instance.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyMod.Shift | monacoInstance.KeyCode.KeyF, () => onSearch?.());
    instance.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyMod.Shift | monacoInstance.KeyCode.KeyT, () => onTypescript?.());
    instance.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyMod.Shift | monacoInstance.KeyCode.KeyS, () => onSchema?.());
  }

  return (
    <div className={`rounded-2xl border bg-white p-3 ${highlighted ? 'border-indigo-300 shadow-sm shadow-indigo-100' : 'border-slate-200'}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{ariaLabel}</p>
        {onUpload ? (
          <>
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-700"
              aria-label={uploadLabel ?? `Upload ${ariaLabel}`}
              title={uploadLabel ?? `Upload ${ariaLabel}`}
            >
              <Upload className="h-4 w-4" />
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept=".json,application/json,text/plain"
              className="hidden"
              onChange={handleUploadChange}
            />
          </>
        ) : null}
      </div>
      <div className={`h-[65vh] overflow-hidden rounded-xl border focus-within:ring-2 focus-within:ring-indigo-200 md:h-[75vh] 2xl:h-[80vh] ${highlighted ? 'border-indigo-300' : 'border-slate-200'} ${isReadOnly ? 'cursor-default' : 'cursor-text'}`} aria-label={ariaLabel}>
        {fallbackEditor ? (
          <textarea
            value={value}
            onChange={(event) => onChange(event.target.value)}
            readOnly={isReadOnly}
            placeholder={placeholder}
            className="h-full w-full resize-none border-0 bg-white p-3 font-mono text-sm text-slate-900 outline-none"
            aria-label={ariaLabel}
          />
        ) : (
          <Editor
            height="100%"
            language="json"
            value={value}
            onChange={(nextValue: string | undefined) => onChange(nextValue ?? '')}
            onMount={onMount}
            theme={theme}
            options={{
              readOnly: isReadOnly,
              domReadOnly: isReadOnly,
              minimap: { enabled: true },
              lineNumbers: 'on',
              folding: true,
              wordWrap: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              glyphMargin: false,
              contextmenu: true,
              renderLineHighlight: 'gutter',
              mouseStyle: isReadOnly ? 'default' : 'text',
              cursorStyle: 'line',
              cursorBlinking: 'smooth',
              cursorSmoothCaretAnimation: 'on',
              smoothScrolling: true,
              placeholder,
              scrollbar: {
                verticalScrollbarSize: 10,
                horizontalScrollbarSize: 10,
              },
              find: {
                addExtraSpaceOnTop: false,
              },
              padding: {
                top: 12,
                bottom: 12,
              },
              fontSize: 13,
              tabSize: 2,
            }}
          />
        )}
      </div>
      {!validation.valid && value?.trim() ? (
        <p className="mt-2 text-xs text-red-600">Invalid JSON: {validation.reason}</p>
      ) : null}
    </div>
  );
}
