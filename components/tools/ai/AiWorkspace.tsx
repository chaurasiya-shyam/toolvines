'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Download, FileUp, RotateCcw, Sparkles, Square } from 'lucide-react';
import { AiMarkdown, CodeBlock } from '@/components/tools/ai/AiMarkdown';
import {
  AI_TOOLS,
  buildChangeRequest,
  buildToolRequest,
  findFormProblem,
  initialValues,
  type AiField,
  type AiToolConfig,
} from '@/components/tools/ai/ai-tools';
import { cleanTranscript, findDanger, firstCodeBlock, gitCommitCommand, plainText, readMetaDescriptions } from '@/components/tools/ai/ai-output';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { fetchAiCredits, streamAi, type AiCredits, type AiRequest } from '@/lib/ai-service';
import { triggerDownload } from '@/lib/tool-utils';

const MAX_FILE_BYTES = 1_000_000;

/** Earlier versions of this page kept an API key and past answers in the browser. Neither is used any more. */
function forgetOldStorage() {
  try {
    ['toolvines_openai_api_key', 'toolvines_openai_model', 'toolvines_openai_temperature', 'tv_ai_history'].forEach((key) =>
      localStorage.removeItem(key),
    );
  } catch {
    // Storage is blocked, so there is nothing to remove.
  }
}

function FieldInput({ field, id, value, invalid, onChange }: {
  field: AiField;
  id: string;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  const shared = { id, 'aria-invalid': invalid || undefined, maxLength: field.maxLength };

  if (field.type === 'checkbox') {
    return (
      <label htmlFor={id} className="flex min-h-11 items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
        <input id={id} type="checkbox" checked={value === 'yes'} onChange={(event) => onChange(event.target.checked ? 'yes' : '')} className="h-5 w-5 accent-indigo-600" />
        {field.label}
      </label>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200">
        {field.label}
        {!field.required && field.type !== 'select' && <span className="font-normal text-slate-600 dark:text-slate-400"> (optional)</span>}
      </label>
      {field.type === 'select' ? (
        <select {...shared} value={value} onChange={(event) => onChange(event.target.value)} className="tv-select">
          {field.choices?.map(([choice, label]) => (
            <option key={choice} value={choice}>{label}</option>
          ))}
        </select>
      ) : field.type === 'textarea' ? (
        <textarea {...shared} rows={field.rows} value={value} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} className="tv-textarea resize-y" />
      ) : (
        <input {...shared} type="text" value={value} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} className="tv-input" />
      )}
    </div>
  );
}

function MetaDescriptions({ text }: { text: string }) {
  const options = readMetaDescriptions(text);
  if (options.length === 0) return <AiMarkdown text={text} />;
  return (
    <ul className="space-y-3">
      {options.map((option) => (
        <li key={option} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <p className="text-sm text-slate-600 dark:text-slate-400">example.com › your-page</p>
          <p className="text-lg text-blue-800 dark:text-blue-300">Your page title</p>
          <p className="text-[15px] leading-6 text-slate-800 dark:text-slate-200">{option}</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-sm text-slate-600 dark:text-slate-400">{option.length} characters</span>
            <CopyBtn value={option} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Answer({ config, text }: { config: AiToolConfig; text: string }) {
  if (config.output === 'meta-descriptions') return <MetaDescriptions text={text} />;
  if (config.output === 'commit') return <CodeBlock code={firstCodeBlock(text)} language="commit message" wrap />;
  if (config.output === 'code' && !text.includes('```')) return <CodeBlock code={text} language={config.codeLanguage} />;
  return <AiMarkdown text={text} />;
}

export default function AiWorkspace({ tool, onResultChange }: ToolRendererProps) {
  const config = AI_TOOLS[tool.id];
  const formId = useId();
  const resultRef = useRef<HTMLElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastRequest = useRef<AiRequest | null>(null);
  const creditsRevision = useRef(0);

  const [values, setValues] = useState(() => initialValues(config));
  const [versions, setVersions] = useState<{ text: string; truncated: boolean }[]>([]);
  const [shown, setShown] = useState(0);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [problem, setProblem] = useState<{ fieldId: string; message: string } | null>(null);
  const [change, setChange] = useState('');
  const [credits, setCredits] = useState<AiCredits | null>(null);

  const busy = draft !== null;
  const answer = versions[shown];
  const inputId = (fieldId: string) => `${formId}-${fieldId}`;

  useEffect(() => {
    forgetOldStorage();
    let active = true;
    const initialRevision = creditsRevision.current;
    void fetchAiCredits().then((next) => {
      // A slow initial status request must not overwrite a newer completed AI response.
      if (active && creditsRevision.current === initialRevision) setCredits(next);
    });
    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, []);

  function setValue(fieldId: string, value: string) {
    setValues((current) => ({ ...current, [fieldId]: value }));
    setProblem(null);
  }

  async function send(request: AiRequest) {
    const controller = new AbortController();
    abortRef.current = controller;
    lastRequest.current = request;
    setError('');
    setDraft('');
    resultRef.current?.scrollIntoView?.({ behavior: 'smooth', block: window.innerWidth < 1024 ? 'start' : 'nearest' });

    let received = '';
    const keep = (text: string, truncated: boolean) => {
      setVersions((current) => [...current, { text, truncated }]);
      setShown(versions.length);
    };

    try {
      const result = await streamAi(request, {
        signal: controller.signal,
        onText: (text) => {
          received = text;
          setDraft(text);
        },
      });
      keep(result.text, result.truncated);
      if (result.credits) {
        creditsRevision.current += 1;
        setCredits(result.credits);
      }
      setChange('');
      onResultChange?.({ title: tool.name, status: 'success' });
    } catch (cause) {
      if (controller.signal.aborted) {
        if (received.trim()) keep(received, true);
        return;
      }
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.');
      onResultChange?.({ title: tool.name, status: 'error' });
    } finally {
      setDraft(null);
    }
  }

  function generate() {
    if (busy) return;
    const found = findFormProblem(tool.id, values);
    setProblem(found);
    if (found) {
      document.getElementById(inputId(found.fieldId))?.focus();
      return;
    }
    void send(buildToolRequest(tool.id, values));
  }

  function askForChange(text: string) {
    if (busy || !answer || !text.trim()) return;
    void send(buildChangeRequest(tool.id, values, answer.text, text.trim()));
  }

  async function openFile(file: File | undefined) {
    if (!file) return;
    const main = config.fields[0];
    if (file.size > MAX_FILE_BYTES) {
      setProblem({ fieldId: main.id, message: 'That file is too large. Please use a text file under 1 MB.' });
      return;
    }
    setValue(main.id, cleanTranscript(await file.text()));
  }

  const copyText = answer ? (config.copiesCodeOnly || config.output === 'commit' ? firstCodeBlock(answer.text) : config.copiesPlainText ? plainText(answer.text) : answer.text) : '';
  // Code blocks and meta descriptions already have a Copy button on each piece.
  const hasOwnCopyButtons = config.output !== 'document' || (config.copiesCodeOnly && answer?.text.includes('```'));
  const danger = answer ? findDanger(tool.id, answer.text) : null;
  const mainFields = config.fields.filter((field) => field.type !== 'select');
  const choices = config.fields.filter((field) => field.type === 'select');

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-2 lg:items-start">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          generate();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            generate();
          }
        }}
        className="min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <button type="button" onClick={() => { setValues({ ...initialValues(config), ...config.example }); setProblem(null); }} className="min-h-11 text-sm font-semibold text-indigo-700 hover:underline dark:text-indigo-300">
            Try an example
          </button>
          {config.accepts && (
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md text-sm font-semibold text-indigo-700 focus-within:outline-2 focus-within:outline-indigo-600 hover:underline dark:text-indigo-300">
              <FileUp aria-hidden className="h-4 w-4" /> Open a text file
              <input
                type="file"
                accept={config.accepts}
                className="sr-only"
                onChange={(event) => {
                  void openFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </label>
          )}
        </div>

        {mainFields.map((field) => (
          <FieldInput key={field.id} field={field} id={inputId(field.id)} value={values[field.id]} invalid={problem?.fieldId === field.id} onChange={(value) => setValue(field.id, value)} />
        ))}
        {choices.length > 0 && (
          <div className={`grid gap-4 ${choices.length > 1 ? 'sm:grid-cols-2' : ''}`}>
            {choices.map((field) => (
              <FieldInput key={field.id} field={field} id={inputId(field.id)} value={values[field.id]} invalid={false} onChange={(value) => setValue(field.id, value)} />
            ))}
          </div>
        )}

        {problem && <StatusBadge type="error">{problem.message}</StatusBadge>}

        <div className="space-y-2.5">
          <ActionBtn type="submit" size="lg" fullWidth disabled={busy} icon={<Sparkles className="h-4 w-4" />} onClick={undefined}>
            {busy ? 'Writing…' : answer ? 'Generate again' : 'Generate'}
          </ActionBtn>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {credits ? `${credits.remaining} of ${credits.limit} free credits left today. ` : ''}
            Each answer uses {config.credits === 1 ? '1 credit' : `${config.credits} credits`}.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your text is sent to our AI service on Amazon Bedrock to write the answer. Leave out passwords and private data.
          </p>
        </div>
      </form>

      <section ref={resultRef} aria-label="Result" aria-busy={busy} className="min-w-0 scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 lg:min-h-80 dark:border-slate-800 dark:bg-slate-900">
        <p role="status" className="sr-only">{busy ? 'Writing the answer' : answer ? 'The answer is ready' : ''}</p>

        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Result</h3>
          {busy ? (
            <ActionBtn variant="secondary" size="sm" icon={<Square className="h-3.5 w-3.5" />} onClick={() => abortRef.current?.abort()}>Stop</ActionBtn>
          ) : versions.length > 1 ? (
            <div className="flex items-center gap-1 text-sm text-slate-700 dark:text-slate-300">
              <button type="button" aria-label="Earlier version" disabled={shown === 0} onClick={() => setShown(shown - 1)} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"><ChevronLeft aria-hidden className="h-4 w-4" /></button>
              Version {shown + 1} of {versions.length}
              <button type="button" aria-label="Later version" disabled={shown === versions.length - 1} onClick={() => setShown(shown + 1)} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"><ChevronRight aria-hidden className="h-4 w-4" /></button>
            </div>
          ) : null}
        </div>

        <div className="mt-3 space-y-4">
          {error && (
            <div className="space-y-3">
              <StatusBadge type="error">{error}</StatusBadge>
              <ActionBtn variant="secondary" size="sm" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => lastRequest.current && void send(lastRequest.current)}>Try again</ActionBtn>
            </div>
          )}

          {busy ? (
            draft ? <Answer config={config} text={draft} /> : (
              <div aria-hidden className="animate-pulse space-y-3 py-2 motion-reduce:animate-none">
                {['w-11/12', 'w-full', 'w-4/5', 'w-2/3'].map((width) => <div key={width} className={`h-4 rounded bg-slate-200 dark:bg-slate-800 ${width}`} />)}
              </div>
            )
          ) : answer ? (
            <>
              {danger && (
                <p role="alert" className="flex gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> {danger}
                </p>
              )}
              <Answer config={config} text={answer.text} />
              {answer.truncated && <p className="text-sm text-amber-800 dark:text-amber-300">This answer is not complete. Ask for a shorter version, or send your text in parts.</p>}

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                {!hasOwnCopyButtons && <CopyBtn value={copyText} />}
                <ActionBtn variant="secondary" icon={<Download className="h-4 w-4" />} onClick={() => triggerDownload(new Blob([copyText], { type: 'text/plain;charset=utf-8' }), config.fileName)}>Download</ActionBtn>
              </div>
              {config.output === 'commit' && <CodeBlock code={gitCommitCommand(answer.text)} language="git command" wrap />}

              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  askForChange(change);
                }}
              >
                <label htmlFor={inputId('change')} className="block text-sm font-semibold text-slate-800 dark:text-slate-200">Want something different?</label>
                <div className="flex flex-wrap gap-2">
                  {config.changes.map((suggestion) => (
                    <button key={suggestion} type="button" onClick={() => askForChange(suggestion)} className="min-h-11 rounded-full border border-slate-300 px-4 text-sm text-slate-700 transition hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-200 dark:hover:text-indigo-300">
                      {suggestion}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input id={inputId('change')} type="text" value={change} maxLength={500} onChange={(event) => setChange(event.target.value)} placeholder="Say what to change" className="tv-input min-w-0" />
                  <ActionBtn type="submit" variant="secondary" disabled={!change.trim()} onClick={undefined}>Update</ActionBtn>
                </div>
              </form>
              <p className="text-sm text-slate-600 dark:text-slate-400">AI can make mistakes. Check names, numbers and code before you use them.</p>
            </>
          ) : !error ? (
            <p className="py-6 text-[15px] text-slate-600 dark:text-slate-400">{config.promise}</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
