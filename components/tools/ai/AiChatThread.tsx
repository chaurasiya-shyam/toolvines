'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bot, Copy, RotateCcw, Send, Sparkles, User, X, ArrowDown, Check, Code, Mic, RefreshCw } from 'lucide-react';
import { callOpenAi } from '@/lib/ai-service';
import { useAiSettings } from '@/hooks/useAiSettings';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface Props {
  systemPrompt: string;
  toolName: string;
  initialDraft?: string;
  placeholder?: string;
  onClose?: () => void;
}

const MAX_TURNS = 20;

// Structured text & code block renderer with dedicated Copy Code buttons
function FormattedChatMessage({ content, isUser }: { content: string; isUser: boolean }) {
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);

  if (isUser) {
    return <p className="whitespace-pre-wrap leading-relaxed font-medium">{content}</p>;
  }

  const handleCopyCode = (codeText: string, idx: number) => {
    navigator.clipboard.writeText(codeText).catch(() => {});
    setCopiedCodeIdx(idx);
    setTimeout(() => setCopiedCodeIdx(null), 1500);
  };

  const lines = content.split('\n');
  const renderedElements: React.ReactNode[] = [];
  let codeBlockBuffer: string[] = [];
  let codeLang = 'code';
  let inCodeBlock = false;
  let codeBlockCount = 0;

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End of code block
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
          </div>
        );
        codeBlockBuffer = [];
        inCodeBlock = false;
        codeLang = 'code';
      } else {
        inCodeBlock = true;
        codeLang = line.trim().replace(/^```/, '') || 'code';
      }
      return;
    }

    if (inCodeBlock) {
      codeBlockBuffer.push(line);
      return;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      renderedElements.push(<div key={`sp-${idx}`} className="h-1.5" />);
      return;
    }

    // Headers
    if (trimmed.startsWith('# ')) {
      renderedElements.push(<h2 key={`h1-${idx}`} className="text-sm font-black text-slate-900 mt-2 mb-1">{trimmed.replace(/^#\s+/, '')}</h2>);
      return;
    }
    if (trimmed.startsWith('## ')) {
      renderedElements.push(<h3 key={`h2-${idx}`} className="text-xs font-bold text-slate-900 mt-2 mb-1">{trimmed.replace(/^##\s+/, '')}</h3>);
      return;
    }
    if (trimmed.startsWith('### ') || trimmed.startsWith('====') || trimmed.startsWith('----')) {
      if (trimmed.startsWith('====') || trimmed.startsWith('----')) return;
      renderedElements.push(<h4 key={`h3-${idx}`} className="text-xs font-bold text-slate-800 mt-1 mb-0.5">{trimmed.replace(/^###\s+/, '')}</h4>);
      return;
    }

    // Bullet lists
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      const text = trimmed.replace(/^[*•-]\s+/, '');
      renderedElements.push(
        <div key={`li-${idx}`} className="flex items-start gap-2 my-0.5 pl-1">
          <span className="text-indigo-500 font-bold text-xs mt-0.5">•</span>
          <span className="text-slate-800 text-xs leading-relaxed">{formatInlineBold(text)}</span>
        </div>
      );
      return;
    }

    // Paragraph
    renderedElements.push(
      <p key={`p-${idx}`} className="text-xs text-slate-800 leading-relaxed my-0.5">
        {formatInlineBold(line)}
      </p>
    );
  });

  if (inCodeBlock && codeBlockBuffer.length > 0) {
    const codeText = codeBlockBuffer.join('\n');
    renderedElements.push(
      <div key="code-end" className="my-2.5 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden shadow-sm">
        <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950/80 border-b border-slate-800 text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-1.5 text-indigo-400 font-bold"><Code className="h-3 w-3" /> code</span>
        </div>
        <pre className="p-3 text-xs font-mono text-slate-100 overflow-x-auto whitespace-pre-wrap leading-relaxed">{codeText}</pre>
      </div>
    );
  }

  return <div className="space-y-0.5">{renderedElements}</div>;
}

function formatInlineBold(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-bold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

export default function AiChatThread({ systemPrompt, toolName, initialDraft, placeholder, onClose }: Props) {
  const [prevInitialDraft, setPrevInitialDraft] = useState(initialDraft);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (initialDraft) {
      return [
        {
          role: 'assistant',
          content: `Here is the initial draft generated from your form:\n\n${initialDraft}`,
          timestamp: 0
        }
      ];
    }
    return [];
  });

  if (initialDraft !== prevInitialDraft) {
    setPrevInitialDraft(initialDraft);
    setMessages(initialDraft ? [
      {
        role: 'assistant',
        content: `Here is the initial draft generated from your form:\n\n${initialDraft}`,
        timestamp: 0
      }
    ] : []);
  }

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [error, setError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const chatScrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { apiKey } = useAiSettings();

  // Scroll detection to toggle "↓ Jump to Bottom" floating badge
  const handleScroll = () => {
    if (!chatScrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatScrollContainerRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 80;
    setShowScrollBottom(isUp);
  };

  // Scroll anchoring
  const scrollToBottom = useCallback(() => {
    if (chatScrollContainerRef.current) {
      chatScrollContainerRef.current.scrollTop = chatScrollContainerRef.current.scrollHeight;
      setShowScrollBottom(false);
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, streamingText, scrollToBottom]);

  // Cmd+K / Ctrl+K shortcut to focus chat input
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

  // Progressive Token Streaming Animation Simulation
  const streamResponseText = (fullText: string, callback: () => void) => {
    setStreamingText('');
    let currentLen = 0;
    const step = Math.max(1, Math.floor(fullText.length / 40));
    const interval = setInterval(() => {
      currentLen += step;
      if (currentLen >= fullText.length) {
        setStreamingText(fullText);
        clearInterval(interval);
        callback();
      } else {
        setStreamingText(fullText.slice(0, currentLen));
      }
    }, 16);
  };

  async function send(textToSend?: string) {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    const now = typeof window !== 'undefined' ? window.performance.now() : 0;
    const userMsg: ChatMessage = { role: 'user', content: text, timestamp: now };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const historyPayload: { role: 'user' | 'assistant'; content: string }[] = [];

      const hasInitialDraftInHistory = nextMessages.some(m => m.content.includes(initialDraft || '___NEVER_MATCH___'));
      if (initialDraft && !hasInitialDraftInHistory) {
        historyPayload.push({
          role: 'assistant',
          content: `Generated Initial Draft Output:\n\n${initialDraft.slice(0, 3000)}`
        });
      }

      historyPayload.push(...nextMessages.map(({ role, content }) => ({ role: role as 'user' | 'assistant', content })));

      const reply = await callOpenAi({
        apiKey,
        systemPrompt,
        userPrompt: text,
        messages: historyPayload,
        tool: toolName,
      });

      // Stream the response smoothly
      streamResponseText(reply, () => {
        const now = typeof window !== 'undefined' ? window.performance.now() : 0;
        setMessages((prev) => [...prev, { role: 'assistant', content: reply, timestamp: now }]);
        setStreamingText('');
      });
    } catch (e: any) {
      setError(e?.message || 'Generation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function copyMessage(content: string, idx: number) {
    navigator.clipboard.writeText(content).catch(() => {});
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  }

  function clear() {
    setMessages([]);
    setInput('');
    setError('');
    setStreamingText('');
  }

  const remaining = MAX_TURNS - messages.length;

  const quickPrompts = [
    '✨ Make concise',
    '📝 Add setup steps',
    '💼 Professional tone',
    '🔧 Add error handling'
  ];

  return (
    <div className="flex flex-col h-[540px] rounded-2xl border border-indigo-100 bg-white shadow-sm overflow-hidden relative">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-violet-50 shrink-0">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-black text-slate-800 tracking-tight">AI Interactive Chat</p>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-indigo-100 text-indigo-700">10/10 PRO</span>
            </div>
            <p className="text-[10px] text-slate-500">{remaining} exchanges left · Cmd+K to focus</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clear}
              title="Clear thread"
              aria-label="Clear thread"
              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition text-xs font-bold flex items-center gap-1"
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
              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Floating Jump to Bottom Button */}
      {showScrollBottom && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-20 right-6 z-20 flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-600 text-white text-[11px] font-bold shadow-lg hover:bg-indigo-700 transition animate-bounce"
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
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-3">
              <Bot className="h-6 w-6 text-indigo-500" />
            </div>
            <p className="text-sm font-bold text-slate-800 mb-1">Start Refining Your Output</p>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed mb-4">
              Ask follow-up questions, request specific edits, or iterate on your draft.
            </p>
            <div className="flex flex-wrap gap-2 justify-center max-w-sm">
              {quickPrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => send(prompt)}
                  className="text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 px-3 py-1.5 rounded-xl transition"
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
                <div className={`group relative max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-xs font-medium'
                    : 'bg-slate-50 border border-slate-200/80 text-slate-800 rounded-tl-xs shadow-2xs'
                }`}>
                  <FormattedChatMessage content={msg.content} isUser={msg.role === 'user'} />
                  
                  {/* Action toolbar for assistant bubble */}
                  {msg.role === 'assistant' && (
                    <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center gap-3 text-[10px] font-semibold text-slate-500">
                      <button
                        type="button"
                        onClick={() => copyMessage(msg.content, i)}
                        className="hover:text-indigo-600 flex items-center gap-1 transition"
                      >
                        {copiedIdx === i ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                        {copiedIdx === i ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => send(`Regenerate and improve: ${messages[i - 1]?.content || 'previous query'}`)}
                        className="hover:text-indigo-600 flex items-center gap-1 transition"
                      >
                        <RefreshCw className="h-3 w-3" /> Retry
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
            {streamingText && (
              <div className="flex gap-3 justify-start">
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                  <Bot className="h-3.5 w-3.5 text-white" />
                </div>
                <div className="max-w-[85%] rounded-2xl rounded-tl-xs px-4 py-3 text-xs bg-slate-50 border border-slate-200/80 text-slate-800 shadow-2xs">
                  <FormattedChatMessage content={streamingText} isUser={false} />
                  <span className="inline-block w-1.5 h-3 bg-indigo-500 animate-pulse ml-1" />
                </div>
              </div>
            )}

            {/* Quick Action Chips */}
            {!loading && !streamingText && messages.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-1.5 justify-center">
                {quickPrompts.slice(0, 3).map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => send(prompt)}
                    className="text-[10px] font-semibold text-slate-600 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 rounded-lg px-2.5 py-1 transition"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {loading && !streamingText && (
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

        {error && (
          <div className="text-center text-xs text-red-600 bg-red-50 rounded-xl px-4 py-2 border border-red-200">
            {error}
          </div>
        )}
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
            <p className="text-xs text-slate-500">Session limit reached.</p>
            <button type="button" onClick={clear} className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition">Clear &amp; Start Over</button>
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
              className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white transition flex items-center justify-center shadow-xs font-bold text-xs"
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
