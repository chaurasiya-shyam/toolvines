'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Star, Clock, Trash2, ArrowRight } from 'lucide-react';
import { getToolById } from '@/lib/catalog';
import { getRecentlyUsed, getFavorites, toggleFavorite } from '@/lib/cross-tool-history';
import { getToolLink } from '@/lib/site-url';
import { ToolIcon } from '@/components/ui/ToolIcon';
import { Card3DTilt } from '@/components/effects/Card3DTilt';

export function QuickAccessDashboard() {
  const [recents, setRecents] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      setRecents(getRecentlyUsed());
      setFavorites(getFavorites());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!isMounted) return null;

  const activeRecents = recents.map((id) => getToolById(id)).filter((tool): tool is NonNullable<typeof tool> => !!tool);
  const activeFavorites = favorites.map((id) => getToolById(id)).filter((tool): tool is NonNullable<typeof tool> => !!tool);

  if (activeRecents.length === 0 && activeFavorites.length === 0) {
    return null;
  }

  const handleToggleFav = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(id);
    setFavorites(getFavorites());
  };

  const handleClearRecents = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof window !== 'undefined') {
      localStorage.removeItem('tv_recently_used');
      setRecents([]);
    }
  };

  return (
    <section className="px-4 py-8 sm:px-6 lg:px-8 border-b border-border/50 bg-slate-50/30 dark:bg-slate-900/10">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 md:grid-cols-2">
          {/* Favorites Column */}
          {activeFavorites.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" /> Favorites
                </h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {activeFavorites.map((tool) => (
                  <Card3DTilt key={tool.id} intensity={6} className="h-full">
                    <Link
                      href={getToolLink(tool.id)}
                      className="card-spotlight relative overflow-hidden flex min-h-13 items-center justify-between rounded-xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 sm:p-4 pb-4 sm:pb-4.5 shadow-xs hover:border-amber-400 dark:hover:border-amber-700/60 hover:shadow-md hover:-translate-y-0.5 transition-all group h-full"
                    >
                      {/* Full-Card Surface Ambient Gradient Fill */}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-500/8 via-indigo-500/5 to-purple-500/8 dark:from-amber-500/15 dark:via-indigo-500/10 dark:to-purple-500/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                        <ToolIcon toolId={tool.id} categoryId={tool.categoryId} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate group-hover:text-indigo-650 dark:group-hover:text-indigo-400">
                            {tool.name}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{tool.category}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleToggleFav(e, tool.id)}
                        className="ml-3 shrink-0 p-1.5 rounded-lg text-amber-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                        aria-label="Remove favorite"
                      >
                        <Star className="h-4 w-4 fill-amber-400" />
                      </button>
                    </Link>
                  </Card3DTilt>
                ))}
              </div>
            </div>
          )}

          {/* Recently Visited Column */}
          {activeRecents.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-indigo-500" /> Recently Used
                </h3>
                <button
                  type="button"
                  onClick={handleClearRecents}
                  className="text-[10px] font-bold text-rose-600 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear All
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {activeRecents.map((tool) => (
                  <Card3DTilt key={tool.id} intensity={6} className="h-full">
                    <Link
                      href={getToolLink(tool.id)}
                      className="card-spotlight relative overflow-hidden flex min-h-13 items-center justify-between rounded-xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 sm:p-4 pb-4 sm:pb-4.5 shadow-xs hover:border-indigo-400 dark:hover:border-indigo-700/60 hover:shadow-md hover:-translate-y-0.5 transition-all group h-full"
                    >
                      {/* Full-Card Surface Ambient Gradient Fill */}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/8 via-purple-500/5 to-cyan-500/8 dark:from-indigo-500/15 dark:via-purple-500/10 dark:to-cyan-500/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                        <ToolIcon toolId={tool.id} categoryId={tool.categoryId} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate group-hover:text-indigo-650 dark:group-hover:text-indigo-400">
                            {tool.name}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{tool.category}</p>
                        </div>
                      </div>
                      <span className="text-slate-400 dark:text-slate-500 group-hover:text-indigo-650 dark:group-hover:text-indigo-400 transition-transform group-hover:translate-x-0.5 pr-1.5">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  </Card3DTilt>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
