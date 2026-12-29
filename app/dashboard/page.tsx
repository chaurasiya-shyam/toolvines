'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Star, Clock, Trash2, ArrowRight, MessageSquare, RefreshCw, Info, AlertTriangle } from 'lucide-react';
import { getLightToolById as getToolById } from '@/lib/catalog/light';
import { getRecentlyUsed, getFavorites, toggleFavorite } from '@/lib/cross-tool-history';
import { getToolLink } from '@/lib/site-url';

interface FeedbackSubmission {
  id: string;
  type: string;
  message: string;
  email?: string;
  toolId?: string;
  url?: string;
  timestamp: string;
  hasAttachment?: boolean;
}

export default function DashboardPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [recents, setRecents] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackSubmission[]>([]);

  const loadData = () => {
    setRecents(getRecentlyUsed());
    setFavorites(getFavorites());
    try {
      const storedFeedback = localStorage.getItem('tv_feedback_submissions');
      if (storedFeedback) {
        setFeedbackHistory(JSON.parse(storedFeedback));
      } else {
        setFeedbackHistory([]);
      }
    } catch {
      setFeedbackHistory([]);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!isMounted) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 text-center">
        <div className="h-8 w-8 rounded-full border-2 border-slate-200 border-t-indigo-650 animate-spin mx-auto mb-4" />
        <p className="text-xs text-slate-500 font-bold">Loading workspace…</p>
      </div>
    );
  }

  const activeRecents = recents.map((id) => getToolById(id)).filter((tool): tool is NonNullable<typeof tool> => !!tool);
  const activeFavorites = favorites.map((id) => getToolById(id)).filter((tool): tool is NonNullable<typeof tool> => !!tool);

  const handleToggleFav = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(id);
    loadData();
  };

  const handleClearRecents = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    localStorage.removeItem('tv_recently_used');
    loadData();
  };

  const handleClearFeedback = () => {
    localStorage.removeItem('tv_feedback_submissions');
    loadData();
  };

  const hasAnyData = activeRecents.length > 0 || activeFavorites.length > 0 || feedbackHistory.length > 0;

  return (
    <main className="min-h-[80vh] bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-10">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* Header Title */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">My Workspace</h1>
            <p className="text-slate-500 text-sm mt-1">Manage your favorite tools and inspect feedback tickets.</p>
          </div>
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-650 hover:bg-slate-50"
            title="Refresh dashboard"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </header>

        {/* Sync Info Banner */}
        <div className="mb-8 rounded-2xl border border-indigo-150 bg-indigo-50/50 p-4 shadow-2xs flex gap-3 items-start">
          <Info className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
          <div className="text-xs text-indigo-900 leading-relaxed font-medium">
            <strong className="font-bold">Sync Info:</strong> To respect your privacy, all favorites and feedback submissions are saved locally in your browser cache. A future upgrade will introduce secure cloud synchronization across your devices.
          </div>
        </div>

        {!hasAnyData ? (
          /* Empty Dashboard State */
          <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-250 bg-white p-12 text-center min-h-[360px] shadow-sm">
            <div className="h-16 w-16 rounded-full bg-slate-50 flex items-center justify-center text-3xl mb-4 text-slate-400">
              🛠️
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Your Workspace is Empty</h3>
            <p className="max-w-md text-sm leading-relaxed text-slate-500 mb-6">
              You haven&apos;t favorited or submitted feedback for any tools yet. Start exploring our high-performance calculators, converters, and encoders.
            </p>
            <Link
              href="/tools"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white shadow-md hover:bg-indigo-700"
            >
              Explore All Tools <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            
            {/* Quick Favorites & Recents Grid */}
            <div className="grid gap-6 md:grid-cols-2">
              
              {/* Favorites Column */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="text-sm font-black uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" /> Favorites ({activeFavorites.length})
                </h2>
                {activeFavorites.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 italic">No favorite tools marked yet. Click the star on any tool page.</div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeFavorites.map((tool) => (
                      <Link
                        key={tool.id}
                        href={getToolLink(tool.id)}
                        className="flex min-h-12 items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:border-indigo-300 hover:shadow-sm transition group"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate group-hover:text-indigo-600">
                            {tool.name}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">{tool.category}</p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleToggleFav(e, tool.id)}
                          className="ml-3 shrink-0 p-1.5 rounded-lg text-amber-500 hover:bg-slate-50"
                          title="Remove favorite"
                        >
                          <Star className="h-4 w-4 fill-amber-400" />
                        </button>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Recently Visited Column */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-indigo-500" /> Recently Used ({activeRecents.length})
                  </h2>
                  {activeRecents.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearRecents}
                      className="text-[10px] font-bold text-rose-600 hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Clear All
                    </button>
                  )}
                </div>
                {activeRecents.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 italic">No recently used tools in memory.</div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeRecents.map((tool) => (
                      <Link
                        key={tool.id}
                        href={getToolLink(tool.id)}
                        className="flex min-h-12 items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:border-indigo-300 hover:shadow-sm transition group"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate group-hover:text-indigo-600">
                            {tool.name}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">{tool.category}</p>
                        </div>
                        <span className="text-slate-400 group-hover:text-indigo-600 transition-transform group-hover:translate-x-0.5 pr-1.5">
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Past Feedback Log Section */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <h2 className="text-sm font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                  <MessageSquare className="h-4.5 w-4.5 text-indigo-650" /> Feedback Submissions ({feedbackHistory.length})
                </h2>
                {feedbackHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearFeedback}
                    className="text-[10px] font-bold text-rose-600 hover:underline flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear Feedback History
                  </button>
                )}
              </div>
              {feedbackHistory.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400 italic">No feedback tickets submitted from this browser.</div>
              ) : (
                <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                  {feedbackHistory.map((item) => (
                    <div key={item.id} className="p-3.5 rounded-xl border border-slate-150 bg-slate-50/50 flex flex-col sm:flex-row justify-between gap-3">
                      <div className="space-y-1.5 max-w-2xl">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase
                            ${item.type === 'issue' ? 'bg-red-50 text-red-700 border border-red-150' : 
                              item.type === 'feature' ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' : 
                              'bg-indigo-50 text-indigo-700 border border-indigo-150'}`}
                          >
                            {item.type}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">{new Date(item.timestamp).toLocaleString()}</span>
                          {item.toolId && (
                            <span className="text-[10px] font-semibold text-indigo-650 bg-indigo-50/40 px-2 py-0.5 rounded">Context: {item.toolId}</span>
                          )}
                          {item.hasAttachment && (
                            <span className="text-[9px] font-bold text-indigo-750 bg-amber-100 border border-amber-250 px-2 rounded-full">📷 Image Attached</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-800 font-semibold leading-relaxed break-words">{item.message}</p>
                      </div>
                      {item.email && (
                        <div className="text-right shrink-0">
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Reply Email</p>
                          <p className="text-xs text-slate-700 font-bold">{item.email}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}
      </div>
    </main>
  );
}
