'use client';

import { useMemo, useState, useRef, useEffect } from 'react';
import { searchJson, type JsonSearchMode } from '@/lib/json/search';
import { X, ChevronUp, ChevronDown, ChevronsUp, ChevronsDown } from 'lucide-react';

type JsonSearchModalProps = {
  input: string;
  isOpen: boolean;
  onClose: () => void;
};

function highlightMatches(
  text: string,
  query: string,
  mode: JsonSearchMode,
  currentMatchIndex?: number,
  matchRefs?: React.RefObject<HTMLElement[]>
): React.ReactElement {
  if (!query.trim()) return <>{text}</>;
  
  try {
    const parts: React.ReactElement[] = [];
    let lastIndex = 0;
    const searchRegex = mode === 'regex' 
      ? new RegExp(query, 'gi') 
      : new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    
    let match;
    let matchIndex = 0;
    while ((match = searchRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(<span key={`text-${matchIndex}`}>{text.slice(lastIndex, match.index)}</span>);
      }
      
      const isCurrentMatch = currentMatchIndex !== undefined && matchIndex === currentMatchIndex;
      parts.push(
        <mark
          key={`match-${matchIndex}`}
          ref={matchRefs ? (el) => {
            if (el) {
              matchRefs.current[matchIndex] = el;
            }
          } : undefined}
          className={
            isCurrentMatch
              ? 'bg-orange-300 font-bold ring-2 ring-orange-500'
              : 'bg-yellow-200 font-semibold'
          }
        >
          {match[0]}
        </mark>
      );
      lastIndex = match.index + match[0].length;
      matchIndex++;
      
      if (match.index === searchRegex.lastIndex) {
        searchRegex.lastIndex++;
      }
    }
    
    if (lastIndex < text.length) {
      parts.push(<span key={`text-${matchIndex}`}>{text.slice(lastIndex)}</span>);
    }
    
    return <>{parts}</>;
  } catch {
    return <>{text}</>;
  }
}

export function JsonSearchModal({ input, isOpen, onClose }: JsonSearchModalProps) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<JsonSearchMode>('value');
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const matchRefs = useRef<HTMLElement[]>([]);

  const result = useMemo(() => {
    if (!query.trim()) return null;
    return searchJson(input, query, mode);
  }, [input, mode, query]);

  const hitCount = result?.ok ? result.hits.length : 0;

  // Scroll to current match
  useEffect(() => {
    if (matchRefs.current[currentMatchIndex]) {
      matchRefs.current[currentMatchIndex].scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [currentMatchIndex]);

  // Reset match refs when query, mode, or input changes
  useEffect(() => {
    matchRefs.current = [];
  }, [query, mode, input]);

  // Navigation functions
  const goToNext = () => {
    if (hitCount > 0) {
      setCurrentMatchIndex((prev) => (prev + 1) % hitCount);
    }
  };

  const goToPrevious = () => {
    if (hitCount > 0) {
      setCurrentMatchIndex((prev) => (prev - 1 + hitCount) % hitCount);
    }
  };

  const goToFirst = () => setCurrentMatchIndex(0);
  const goToLast = () => setCurrentMatchIndex(Math.max(0, hitCount - 1));

  const goToMatch = (index: number) => {
    if (index >= 0 && index < hitCount) {
      setCurrentMatchIndex(index);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/40">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Search in JSON</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:text-slate-200"
            aria-label="Close search"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search Controls */}
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCurrentMatchIndex(0);
              }}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-800"
              placeholder="Type to search..."
              aria-label="Search JSON"
              autoFocus
            />
            {result?.ok && hitCount > 0 && (
              <span className="shrink-0 rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white">
                {currentMatchIndex + 1} / {hitCount}
              </span>
            )}
          </div>
          
          <div className="flex items-center justify-between gap-3">
            {/* Mode selector */}
            <div className="flex gap-1">
              {(['key', 'value', 'regex'] as const).map((candidate) => (
                <button
                  key={candidate}
                  type="button"
                  onClick={() => {
                    setMode(candidate);
                    setCurrentMatchIndex(0);
                  }}
                  className={[
                    'rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition-colors',
                    mode === candidate
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-indigo-300',
                  ].join(' ')}
                >
                  {candidate}
                </button>
              ))}
            </div>

            {/* Navigation controls */}
            {hitCount > 0 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={goToFirst}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40"
                  title="First match"
                  aria-label="Go to first match"
                >
                  <ChevronsUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goToPrevious}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40"
                  title="Previous match"
                  aria-label="Go to previous match"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40"
                  title="Next match"
                  aria-label="Go to next match"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goToLast}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40"
                  title="Last match"
                  aria-label="Go to last match"
                >
                  <ChevronsDown className="h-4 w-4" />
                </button>
                
                {/* Jump to match number */}
                <input
                  type="number"
                  min="1"
                  max={hitCount}
                  placeholder="1"
                  value={currentMatchIndex < 0 ? '' : currentMatchIndex + 1}
                  onChange={(e) => {
                    if (e.target.value === '') {
                      setCurrentMatchIndex(-1);
                      return;
                    }
                    const num = parseInt(e.target.value, 10);
                    if (!isNaN(num)) {
                      goToMatch(num - 1);
                    }
                  }}
                  onBlur={() => {
                    if (currentMatchIndex < 0) setCurrentMatchIndex(0);
                  }}
                  className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-center text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 dark:border-slate-800"
                  title="Jump to match"
                  aria-label="Jump to match number"
                />
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {/* Error message */}
          {result?.ok === false && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
              {result.error}
            </p>
          )}

          {/* No matches */}
          {result?.ok && hitCount === 0 && query.trim() && (
            <p className="py-12 text-center text-sm text-slate-400">No matches found.</p>
          )}

          {/* Highlighted JSON display */}
          {result?.ok && hitCount > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <pre className="overflow-x-auto text-sm font-mono leading-relaxed text-slate-700 dark:text-slate-300">
                {highlightMatches(input, query, mode, currentMatchIndex, matchRefs)}
              </pre>
            </div>
          )}
        </div>

        {/* Footer help text */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 dark:border-slate-800 dark:bg-slate-950/40">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold">Tip:</span> Current match is highlighted in <span className="bg-orange-300 px-1 font-semibold">orange</span>, others in <span className="bg-yellow-200 px-1">yellow</span>
          </p>
        </div>
      </div>
    </div>
  );
}

// Keep the inline version for backward compatibility
export function JsonSearch({ input }: { input: string }) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<JsonSearchMode>('value');

  const result = useMemo(() => {
    if (!query.trim()) return null;
    return searchJson(input, query, mode);
  }, [input, mode, query]);

  const hitCount = result?.ok ? result.hits.length : 0;

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Search input with match count */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 dark:border-slate-800"
            placeholder="Search in JSON..."
            aria-label="Search JSON"
          />
          {result?.ok && hitCount > 0 && (
            <span className="shrink-0 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white">
              {hitCount} {hitCount === 1 ? 'match' : 'matches'}
            </span>
          )}
        </div>
        
        <div className="flex gap-1">
          {(['key', 'value', 'regex'] as const).map((candidate) => (
            <button
              key={candidate}
              type="button"
              onClick={() => setMode(candidate)}
              className={[
                'rounded-full border px-3 py-1 text-xs font-semibold capitalize transition-colors',
                mode === candidate
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-indigo-300',
              ].join(' ')}
            >
              {candidate}
            </button>
          ))}
        </div>
      </div>

      {/* Error message */}
      {result?.ok === false && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {result.error}
        </p>
      )}

      {/* No matches */}
      {result?.ok && hitCount === 0 && query.trim() && (
        <p className="py-8 text-center text-sm text-slate-400">No matches found.</p>
      )}

      {/* Highlighted JSON display */}
      {result?.ok && hitCount > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <pre className="overflow-x-auto text-xs font-mono leading-relaxed text-slate-700 dark:text-slate-300">
            {highlightMatches(input, query, mode)}
          </pre>
        </div>
      )}

    </div>
  );
}
