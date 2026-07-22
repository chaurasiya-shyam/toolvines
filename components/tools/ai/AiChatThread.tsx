'use client';

import { useRef, useState } from 'react';
import { Bot, Copy, RotateCcw, Send, Sparkles, User, X } from 'lucide-react';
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
  placeholder?: string;
  onClose?: () => void;
}

const MAX_TURNS = 20;

export default function AiChatThread({ systemPrompt, toolName, placeholder, onClose }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { apiKey } = useAiSettings();

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: text, timestamp: Date.now() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    setError('');
    setLoading(true);

    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const history = next.map(({ role, content }) => ({ role, content }));
      const reply = await callOpenAi({
        apiKey,
        systemPrompt,
        userPrompt: text,
        messages: history,
        tool: toolName,
      });
      const assistantMsg: ChatMessage = { role: 'assistant', content: reply, timestamp: Date.now() };
      setMessages((prev) => [...prev, assistantMsg]);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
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
  }

  const remaining = MAX_TURNS - messages.length;

  return (
    <div className="flex flex-col h-[540px] rounded-2xl border border-indigo-100 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-violet-50 shrink-0">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <div>
            <p className="text-xs font-black text-slate-800">AI Chat Thread</p>
            <p className="text-[10px] text-slate-500">{remaining} exchanges left · session only</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clear}
              title="Clear thread"
              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="h-14 w-14 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
              <Bot className="h-7 w-7 text-indigo-400" />
            </div>
            <p className="text-sm font-bold text-slate-700 mb-1">Start a conversation</p>
            <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
              Ask follow-up questions, request edits, or iterate on any previous output. Context carries across messages.
            </p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="h-3.5 w-3.5 text-white" />
                </div>
              )}
              <div className={`group relative max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-sm'
                  : 'bg-slate-100 text-slate-800 rounded-tl-sm'
              }`}>
                <p className="whitespace-pre-wrap">{msg.content}</p>
                <button
                  type="button"
                  onClick={() => copyMessage(msg.content, i)}
                  className={`absolute -top-1 ${msg.role === 'user' ? '-left-7' : '-right-7'} opacity-0 group-hover:opacity-100 transition p-1.5 rounded-lg bg-white border border-slate-200 shadow-sm text-slate-500 hover:text-indigo-600`}
                  title="Copy"
                >
                  {copiedIdx === i ? (
                    <span className="text-[10px] font-bold text-emerald-600">✓</span>
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
              {msg.role === 'user' && (
                <div className="h-7 w-7 rounded-full bg-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="h-3.5 w-3.5 text-slate-600" />
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex gap-3 justify-start">
            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0">
              <Bot className="h-3.5 w-3.5 text-white animate-pulse" />
            </div>
            <div className="bg-slate-100 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        {error && (
          <div className="text-center text-xs text-red-500 bg-red-50 rounded-xl px-4 py-2 border border-red-100">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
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
          <div className="flex gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={placeholder || 'Ask a follow-up question or request edits\u2026'}
              rows={2}
              className="flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition"
              disabled={loading}
            />
            <button
              type="button"
              onClick={send}
              disabled={loading || !input.trim()}
              className="h-full px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white transition flex items-center justify-center"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        )}
        <p className="text-[10px] text-slate-400 mt-1.5 text-center">Enter to send · Shift+Enter for new line · Session-only, not stored</p>
      </div>
    </div>
  );
}
