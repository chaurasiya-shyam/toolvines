'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  Copy,
  RotateCcw,
  Send,
  Sparkles,
  User,
  X,
  ArrowDown,
  Check,
  Code,
  Download,
  RefreshCw,
} from 'lucide-react';
import { streamAi } from '@/lib/ai-service';
import { useAiSettings } from '@/hooks/useAiSettings';
import type { AiGenerateOptions } from '@/lib/ai/types';
import { triggerDownload } from '@/lib/tool-utils';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface Props {
  systemPrompt: string;
  toolName: string;
  initialDraft?: string;
  externalStreamingText?: string;
  options?: AiGenerateOptions;
  providerLabel?: string;
  placeholder?: string;
  onClose?: () => void;
  onQuotaUpdate?: (remaining?: number, limit?: number, budgetShieldActive?: boolean) => void;
}

const MAX_TURNS = 10;

function formatInlineSegments(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={i} className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[11px] text-indigo-700">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function isTableRow(trimmedLine: string): boolean {
  return trimmedLine.startsWith('|') && trimmedLine.endsWith('|') && trimmedLine.length > 2;
}

function isTableSeparator(trimmedLine: string): boolean {
  const cells = trimmedLine.split('|').slice(1, -1);
  return cells.length > 0 && cells.every((c) => /^[\s:-]+$/.test(c));
}

function parseTableCells(trimmedLine: string): string[] {
  return trimmedLine
    .split('|')
    .slice(1, -1)
    .map((c) => c.trim());
}

function escapeCsvCell(value: string): string {
  const cleaned = value.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  if (/[",\n\r]/.test(cleaned)) {
    return `"${cleaned.replace(/"/g, '""')}"`;
  }
  return cleaned;
}

function downloadMarkdownTableAsCsv(headerCells: string[], bodyRows: string[][]) {
  const csvLines = [headerCells.map(escapeCsvCell).join(',')];
  for (const row of bodyRows) {
    csvLines.push(row.map(escapeCsvCell).join(','));
  }
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, 'ai-table-export.csv');
}

// Structured text, Markdown table & code block renderer with Copy Code buttons
export function FormattedChatMessage({ content, isUser }: { content: string; isUser: boolean }) {
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);

  if (isUser) {
    return <p className="whitespace-pre-wrap leading-relaxed font-medium">{content}</p>;
  }

  const handleCopyCode = (codeText: string, idx: number) => {
    navigator.clipboard?.writeText(codeText).catch(() => {});
    setCopiedCodeIdx(idx);
    setTimeout(() => setCopiedCodeIdx(null), 1500);
  };

  const lines = content.split('\n');
  const renderedElements: React.ReactNode[] = [];
  let codeBlockBuffer: string[] = [];
  let codeLang = 'code';
  let inCodeBlock = false;
  let codeBlockCount = 0;

  let tableBuffer: string[] = [];

  const flushTable = (keyPrefix: string) => {
    if (tableBuffer.length === 0) return;
    const rawRows = [...tableBuffer];
    tableBuffer = [];

    const hasSeparator = rawRows.length >= 2 && isTableSeparator(rawRows[1]);
    const headerCells = parseTableCells(rawRows[0]);
    const bodyLines = (hasSeparator ? rawRows.slice(2) : rawRows.slice(1)).filter(
      (r) => !isTableSeparator(r),
    );
    const parsedBodyRows = bodyLines.map((rowLine) => parseTableCells(rowLine));

    renderedElements.push(
      <div key={keyPrefix} className="my-2 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between px-2.5 py-1 bg-slate-50 border-b border-slate-200 text-[10px]">
          <span className="font-bold text-slate-500">
            {parsedBodyRows.length} row{parsedBodyRows.length === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            onClick={() => downloadMarkdownTableAsCsv(headerCells, parsedBodyRows)}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
          >
            <Download className="h-2.5 w-2.5" /> Export CSV
          </button>
        </div>
        <table className="w-full border-collapse text-left text-[11px]">
          <thead className="bg-slate-100/90 text-slate-800">
            <tr>
              {headerCells.map((cell, ci) => (
                <th key={ci} className="border-b border-slate-200 px-2.5 py-1.5 font-bold">
                  {formatInlineSegments(cell)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {parsedBodyRows.map((cells, ri) => (
              <tr key={ri} className="hover:bg-slate-50/70">
                {cells.map((cell, ci) => (
                  <td key={ci} className="px-2.5 py-1.5 text-slate-700 align-top">
                    {formatInlineSegments(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    );
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      flushTable(`tbl-pre-${idx}`);
      if (inCodeBlock) {
        const codeText = codeBlockBuffer.join('\n');
        const currentCodeIdx = codeBlockCount++;
        renderedElements.push(
          <div key={`code-${idx}`} className="my-2.5 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden shadow-sm">
            <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950/80 border-b border-slate-800 text-[10px] font-mono text-slate-400">
              <span className="flex items-center gap-1.5 text-indigo-400 font-bold">
                <Code className="h-3 w-3" />
                {codeLang || 'code'}
              </span>
              <button
                type="button"
                onClick={() => handleCopyCode(codeText, currentCodeIdx)}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition text-[10px] font-sans font-semibold"
              >
                {copiedCodeIdx === currentCodeIdx ? (
                  <span className="text-emerald-400 flex items-center gap-1">✓ Copied</span>
                ) : (
                  <>
                    <Copy className="h-2.5 w-2.5" /> Copy Code
                  </>
                )}
              </button>
            </div>
            <pre className="p-3 text-xs font-mono text-slate-100 overflow-x-auto whitespace-pre-wrap leading-relaxed">{codeText}</pre>
          </div>,
        );
        codeBlockBuffer = [];
        inCodeBlock = false;
        codeLang = 'code';
      } else {
        inCodeBlock = true;
        codeLang = trimmed.replace(/^```/, '') || 'code';
      }
      return;
    }

    if (inCodeBlock) {
      codeBlockBuffer.push(line);
      return;
    }

    if (isTableRow(trimmed)) {
      tableBuffer.push(trimmed);
      return;
    } else if (tableBuffer.length > 0) {
      flushTable(`tbl-${idx}`);
    }

    if (!trimmed) {
      renderedElements.push(<div key={`sp-${idx}`} className="h-1.5" />);
      return;
    }

    if (trimmed.startsWith('# ')) {
      renderedElements.push(
        <h2 key={`h1-${idx}`} className="text-sm font-black text-slate-900 mt-2 mb-1">
          {formatInlineSegments(trimmed.replace(/^#\s+/, ''))}
        </h2>,
      );
      return;
    }
    if (trimmed.startsWith('## ')) {
      renderedElements.push(
        <h3 key={`h2-${idx}`} className="text-xs font-bold text-slate-900 mt-2 mb-1">
          {formatInlineSegments(trimmed.replace(/^##\s+/, ''))}
        </h3>,
      );
      return;
    }
    if (trimmed.startsWith('### ') || trimmed.startsWith('#### ') || trimmed.startsWith('====') || trimmed.startsWith('----')) {
      if (trimmed.startsWith('====') || trimmed.startsWith('----')) {
        renderedElements.push(<hr key={`hr-${idx}`} className="my-2 border-slate-200/70" />);
        return;
      }
      renderedElements.push(
        <h4 key={`h3-${idx}`} className="text-xs font-bold text-slate-800 mt-1.5 mb-0.5">
          {formatInlineSegments(trimmed.replace(/^#{3,4}\s+/, ''))}
        </h4>,
      );
      return;
    }

    if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      const text = trimmed.replace(/^[*•-]\s+/, '');
      renderedElements.push(
        <div key={`li-${idx}`} className="flex items-start gap-2 my-0.5 pl-1">
          <span className="text-indigo-500 font-bold text-xs mt-0.5">•</span>
          <span className="text-slate-800 text-xs leading-relaxed">{formatInlineSegments(text)}</span>
        </div>,
      );
      return;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
      renderedElements.push(
        <div key={`oli-${idx}`} className="flex items-start gap-2 my-0.5 pl-1">
          <span className="text-indigo-600 font-bold text-xs mt-0.5 shrink-0">{numMatch?.[1]}</span>
          <span className="text-slate-800 text-xs leading-relaxed">{formatInlineSegments(numMatch?.[2] || trimmed)}</span>
        </div>,
      );
      return;
    }

    renderedElements.push(
      <p key={`p-${idx}`} className="text-xs text-slate-800 leading-relaxed my-0.5">
        {formatInlineSegments(line)}
      </p>,
    );
  });

  flushTable('tbl-end');

  if (inCodeBlock && codeBlockBuffer.length > 0) {
    const codeText = codeBlockBuffer.join('\n');
    renderedElements.push(
      <div key="code-end" className="my-2.5 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden shadow-sm">
        <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950/80 border-b border-slate-800 text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-1.5 text-indigo-400 font-bold">
            <Code className="h-3 w-3" /> {codeLang || 'code'}
          </span>
        </div>
        <pre className="p-3 text-xs font-mono text-slate-100 overflow-x-auto whitespace-pre-wrap leading-relaxed">{codeText}</pre>
      </div>,
    );
  }

  return <div className="space-y-0.5">{renderedElements}</div>;
}

export default function AiChatThread({
  systemPrompt,
  toolName,
  initialDraft,
  externalStreamingText,
  options,
  providerLabel,
  placeholder,
  onClose,
  onQuotaUpdate,
}: Props) {
  const [prevInitialDraft, setPrevInitialDraft] = useState(initialDraft);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (initialDraft) {
      return [
        {
          role: 'assistant',
          content: initialDraft,
          timestamp: 0,
        },
      ];
    }
    return [];
  });

  if (initialDraft !== prevInitialDraft) {
    setPrevInitialDraft(initialDraft);
    setMessages(
      initialDraft
        ? [
            {
              role: 'assistant',
              content: initialDraft,
              timestamp: 0,
            },
          ]
        : [],
    );
  }

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [chatProviderBadge, setChatProviderBadge] = useState<string>('');
  const [error, setError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const chatScrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { apiKey } = useAiSettings({ lazy: true });

  const handleScroll = () => {
    if (!chatScrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatScrollContainerRef.current;
    setShowScrollBottom(scrollHeight - scrollTop - clientHeight > 80);
  };

  const scrollToBottom = useCallback(() => {
    if (chatScrollContainerRef.current) {
      chatScrollContainerRef.current.scrollTop = chatScrollContainerRef.current.scrollHeight;
      setShowScrollBottom(false);
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, streamingText, externalStreamingText, scrollToBottom]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  async function send(textToSend?: string) {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    const now = typeof window !== 'undefined' ? window.performance.now() : 0;
    const userMsg: ChatMessage = { role: 'user', content: text, timestamp: now };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setError('');
    setStreamingText('');
    setLoading(true);

    try {
      const historyPayload = nextMessages.map(({ role, content }) => ({ role, content }));
      const result = await streamAi(
        {
          apiKey: apiKey || undefined,
          systemPrompt,
          userPrompt: text,
          messages: historyPayload,
          initialDraft,
          options,
          mode: 'chat',
          tool: toolName,
        },
        {
          onMeta: (meta) => {
            onQuotaUpdate?.(meta.quotaRemaining, meta.quotaLimit, meta.budgetShieldActive);
            if (meta.providerType === 'heuristic') {
              setChatProviderBadge('Offline Engine');
            } else if (meta.model) {
              setChatProviderBadge(
                meta.model.includes('claude-haiku')
                  ? 'Bedrock Haiku 4.5'
                  : meta.model.includes('nova')
                    ? 'Bedrock Nova'
                    : meta.provider,
              );
            }
          },
          onDelta: (partial) => {
            setStreamingText(partial);
          },
        },
      );

      const reply = result.text || streamingText || 'No response returned.';
      onQuotaUpdate?.(result.quotaRemaining, result.quotaLimit, result.budgetShieldActive);
      setStreamingText('');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: reply,
          timestamp: typeof window !== 'undefined' ? window.performance.now() : 0,
        },
      ]);
    } catch (e: unknown) {
      setStreamingText('');
      setError(e instanceof Error ? e.message : 'Generation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function copyMessage(content: string, idx: number) {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  }

  function downloadLatestDraft() {
    const latestAssistant =
      [...messages].reverse().find((m) => m.role === 'assistant')?.content || externalStreamingText;
    if (!latestAssistant) return;
    let filename = `${toolName || 'toolvines-ai'}-output.md`;
    let mime = 'text/markdown;charset=utf-8';
    if (toolName === 'sql-query-generator') {
      filename = 'query.sql';
      mime = 'application/sql;charset=utf-8';
    } else if (toolName === 'bash-command-generator') {
      const isPs = options?.bashOs === 'Windows PowerShell';
      filename = isPs ? 'automation.ps1' : 'automation.sh';
      mime = 'text/plain;charset=utf-8';
    } else if (toolName === 'readme-generator') {
      filename = 'README.md';
    } else if (toolName === 'commit-message-generator' || toolName === 'excel-formula-generator') {
      filename = `${toolName}.txt`;
      mime = 'text/plain;charset=utf-8';
    }
    const blob = new Blob([latestAssistant], { type: mime });
    triggerDownload(blob, filename);
  }

  function clear() {
    setMessages([]);
    setInput('');
    setError('');
    setStreamingText('');
  }

  const activeStreaming = externalStreamingText || streamingText;
  const activeBadge = chatProviderBadge || providerLabel;
  const remaining = MAX_TURNS - messages.length;

  const quickPrompts = [
    'Make concise',
    'Add clear examples',
    'Use formal tone',
    'Add edge cases',
  ];

  return (
    <div className="flex flex-col h-[540px] rounded-2xl border border-indigo-100 bg-white shadow-sm overflow-hidden relative">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-violet-50 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-xs shrink-0">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="text-xs font-black text-slate-800 tracking-tight">AI Output &amp; Refinement</p>
              {activeBadge && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-indigo-100 text-indigo-700 truncate max-w-[170px]">
                  {activeBadge}
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-500">{remaining} turns left · Cmd+K focus</p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {(messages.some((m) => m.role === 'assistant') || Boolean(externalStreamingText)) && (
            <button
              type="button"
              onClick={downloadLatestDraft}
              title="Download Markdown output"
              aria-label="Download Markdown output"
              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clear}
              title="Clear thread"
              aria-label="Clear thread"
              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Close chat"
              aria-label="Close chat"
              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Floating Jump to Bottom Button */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="absolute bottom-20 right-6 z-20 flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-600 text-white text-[11px] font-bold shadow-lg hover:bg-indigo-700 transition"
        >
          <ArrowDown className="h-3 w-3" /> Jump to Bottom
        </button>
      )}

      {/* Messages Scroll Container */}
      <div
        ref={chatScrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {messages.length === 0 && !activeStreaming ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-3">
              <Bot className="h-6 w-6 text-indigo-500" />
            </div>
            <p className="text-sm font-bold text-slate-800 mb-1">Ready to Generate &amp; Refine</p>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed mb-4">
              Fill the variables on the left and click Generate AI Draft, or send a direct follow-up prompt below.
            </p>
            <div className="flex flex-wrap gap-2 justify-center max-w-sm">
              {quickPrompts.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => send(prompt)}
                  className="text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 px-3 py-1.5 rounded-xl transition cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <Bot className="h-3.5 w-3.5 text-white" />
                  </div>
                )}
                <div
                  className={`group relative max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-xs font-medium'
                      : 'bg-slate-50 border border-slate-200/80 text-slate-800 rounded-tl-xs shadow-2xs'
                  }`}
                >
                  <FormattedChatMessage content={msg.content} isUser={msg.role === 'user'} />

                  {msg.role === 'assistant' && (
                    <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center gap-3 text-[10px] font-semibold text-slate-500">
                      <button
                        type="button"
                        onClick={() => copyMessage(msg.content, i)}
                        className="hover:text-indigo-600 flex items-center gap-1 transition cursor-pointer"
                      >
                        {copiedIdx === i ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                        {copiedIdx === i ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => send(`Refine and improve: ${messages[i - 1]?.content || 'the draft above'}`)}
                        className="hover:text-indigo-600 flex items-center gap-1 transition cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" /> Refine
                      </button>
                    </div>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div className="h-7 w-7 rounded-full bg-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="h-3.5 w-3.5 text-slate-600" />
                  </div>
                )}
              </div>
            ))}

            {/* Live Streaming Token Output */}
            {activeStreaming && (
              <div className="flex gap-3 justify-start">
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                  <Bot className="h-3.5 w-3.5 text-white" />
                </div>
                <div className="max-w-[88%] rounded-2xl rounded-tl-xs px-4 py-3 text-xs bg-slate-50 border border-slate-200/80 text-slate-800 shadow-2xs">
                  <FormattedChatMessage content={activeStreaming} isUser={false} />
                  <span className="inline-block w-1.5 h-3 bg-indigo-500 animate-pulse ml-1" />
                </div>
              </div>
            )}

            {!loading && !activeStreaming && messages.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-1.5 justify-center">
                {quickPrompts.slice(0, 3).map((prompt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => send(prompt)}
                    className="text-[10px] font-semibold text-slate-600 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 rounded-lg px-2.5 py-1 transition cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {loading && !activeStreaming && (
          <div className="flex gap-3 justify-start">
            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0">
              <Bot className="h-3.5 w-3.5 text-white animate-pulse" />
            </div>
            <div className="bg-slate-100 rounded-2xl rounded-tl-xs px-4 py-3 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        {error && (() => {
          const isFriendlyQuotaNotice = /00:00 UTC|come back tomorrow|credits|capacity/i.test(error);
          return (
            <div
              role="alert"
              className={`text-center text-xs rounded-xl px-4 py-2.5 border leading-relaxed ${
                isFriendlyQuotaNotice
                  ? 'text-amber-900 bg-amber-50 border-amber-200 font-medium'
                  : 'text-red-600 bg-red-50 border-red-200'
              }`}
            >
              {error}
            </div>
          );
        })()}
      </div>

      {/* Input Area */}
      <div className="shrink-0 border-t border-slate-100 p-3 bg-white">
        {remaining <= 3 && remaining > 0 && (
          <p className="text-[10px] text-amber-600 font-semibold mb-2 text-center">
            {remaining} exchange{remaining === 1 ? '' : 's'} remaining in this session
          </p>
        )}
        {remaining <= 0 ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">10-turn thread limit reached. Start a fresh chat to continue.</p>
            <button type="button" onClick={clear} className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition cursor-pointer">
              Clear &amp; Start Over
            </button>
          </div>
        ) : (
          <div className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={placeholder || 'Ask follow-up questions or request edits\u2026 (Cmd+K)'}
                rows={2}
                maxLength={1000}
                className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2 pr-12 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition leading-relaxed"
                disabled={loading}
              />
              <span className="absolute bottom-2 right-2 text-[9px] font-mono text-slate-400">
                {input.length}/1000
              </span>
            </div>
            <button
              type="button"
              onClick={() => send()}
              disabled={loading || !input.trim()}
              title="Send message"
              aria-label="Send message"
              className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white transition flex items-center justify-center shadow-xs font-bold text-xs cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        )}
        <p className="text-[10px] text-slate-400 mt-1.5 text-center flex items-center justify-center gap-2">
          <span>Enter to send</span>
          <span>•</span>
          <span>Shift+Enter for line</span>
          <span>•</span>
          <span>Cmd+K focus</span>
        </p>
      </div>
    </div>
  );
}
