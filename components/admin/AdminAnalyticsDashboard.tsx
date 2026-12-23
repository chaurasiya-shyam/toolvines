'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  FileEdit,
  Globe,
  Lock,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { BlogStudioManager } from '@/components/admin/BlogStudioManager';
import type { AdminAnalyticsOverview, ToolPerformanceRow } from '@/lib/engagement/types';

type ToolTab = 'popular' | 'rated' | 'attention';
type AdminSection = 'analytics' | 'blog' | 'books';

export function AdminAnalyticsDashboard() {
  const [authChecking, setAuthChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [overview, setOverview] = useState<AdminAnalyticsOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [adminSection, setAdminSection] = useState<AdminSection>('analytics');
  const [toolTab, setToolTab] = useState<ToolTab>('popular');
  const [toolQuery, setToolQuery] = useState('');
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  const fetchOverview = useCallback(async (windowDays: number) => {
    setLoadingOverview(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/admin/overview?days=${windowDays}`, {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as AdminAnalyticsOverview & { message?: string };
      if (!res.ok || !data?.ok) {
        setLoadError(data?.message || 'Failed to load analytics overview.');
        return;
      }
      setOverview(data);
    } catch {
      setLoadError('Network error while fetching analytics.');
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/session', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (res) => {
        const data = (await res.json()) as {
          configured?: boolean;
          authenticated?: boolean;
        };
        if (!active) return;
        setConfigured(data.configured !== false);
        const isAuthed = Boolean(data.authenticated);
        setAuthenticated(isAuthed);
        if (isAuthed) {
          void fetchOverview(days);
        }
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Could not connect to admin API.');
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
    };
  }, [days, fetchOverview]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!tokenInput.trim() || isLoggingIn) return;
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ token: tokenInput.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data?.ok) {
        setAuthError(data?.message || 'Authentication failed.');
        return;
      }
      setTokenInput('');
      setAuthenticated(true);
      await fetchOverview(days);
    } catch {
      setAuthError('Network error while verifying token.');
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    setAuthenticated(false);
    setOverview(null);
  }

  async function handleModerate(
    toolId: string,
    commentId: string,
    action: 'hide' | 'publish' | 'delete',
  ) {
    if (moderatingId) return;
    setModeratingId(commentId);
    try {
      const res = await fetch('/api/admin/comments/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ toolId, commentId, action }),
      });
      if (res.ok) {
        await fetchOverview(days);
      }
    } finally {
      setModeratingId(null);
    }
  }

  const displayedToolRows = useMemo<ToolPerformanceRow[]>(() => {
    if (!overview) return [];
    const base =
      toolTab === 'popular'
        ? overview.topTools
        : toolTab === 'rated'
          ? overview.topRatedTools
          : overview.needsAttentionTools;
    const q = toolQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (row) =>
        row.toolName.toLowerCase().includes(q) ||
        row.toolId.toLowerCase().includes(q) ||
        row.categoryId.toLowerCase().includes(q),
    );
  }, [overview, toolTab, toolQuery]);

  if (authChecking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>Checking owner session...</span>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 shadow-lg space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                ToolVines Owner Analytics
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Traffic, sources, tool ratings &amp; comment moderation
              </p>
            </div>
          </div>

          {!configured && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-300">
              <code>ADMIN_ANALYTICS_SECRET</code> is not configured in this environment. On AWS production it is stored in SSM at{' '}
              <code>/toolvines/prod/admin-analytics-secret</code>.
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-secret-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Admin Secret Token
              </label>
              <input
                id="admin-secret-input"
                type="password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste SSM admin analytics secret..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                autoComplete="current-password"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn || !tokenInput.trim()}
              className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 py-2.5 text-sm font-bold text-white transition cursor-pointer"
            >
              {isLoggingIn ? 'Signing in...' : 'Open Analytics Dashboard'}
            </button>
          </form>

          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Protected by HttpOnly signed session cookie and indexed-block (`noindex, nofollow`). Retrieve your key anytime in AWS Systems Manager Parameter Store:{' '}
            <code>/toolvines/prod/admin-analytics-secret</code>.
          </p>
        </div>
      </main>
    );
  }

  const maxDailyViews = Math.max(
    1,
    ...(overview?.daily.map((d) => d.pageviews) ?? [1]),
  );
  const totalDevices = Math.max(
    1,
    (overview?.devices.desktop ?? 0) +
      (overview?.devices.mobile ?? 0) +
      (overview?.devices.tablet ?? 0),
  );
  const maxChannelVisits = Math.max(
    1,
    ...(overview?.channels.map((c) => c.visits) ?? [1]),
  );

  return (
    <main className="min-h-screen bg-slate-50/70 dark:bg-slate-950 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header Bar */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Owner Analytics &amp; Insights</span>
            </div>
            <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
              ToolVines Command Center
            </h1>
            {adminSection === 'analytics' && overview && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Last {overview.days} UTC days · Updated {overview.generatedAt.slice(0, 19).replace('T', ' ')} UTC
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {adminSection === 'analytics' && (
              <>
                {([7, 14, 30] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDays(opt)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      days === opt
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt}d
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => void fetchOverview(days)}
                  disabled={loadingOverview}
                  aria-label="Refresh analytics"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Owner Workspace Navigation Tabs */}
        <nav aria-label="Admin sections" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAdminSection('analytics')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              adminSection === 'analytics'
                ? 'bg-slate-900 text-white dark:bg-indigo-600'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Analytics &amp; Ratings</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminSection('blog')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              adminSection === 'blog'
                ? 'bg-slate-900 text-white dark:bg-indigo-600'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <FileEdit className="h-3.5 w-3.5" />
            <span>Blog Studio (Write &amp; Edit)</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminSection('books')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              adminSection === 'books'
                ? 'bg-slate-900 text-white dark:bg-indigo-600'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>NeelStack Books</span>
          </button>
        </nav>

        {adminSection !== 'analytics' ? (
          <BlogStudioManager
            section={adminSection === 'books' ? 'books' : 'posts'}
            onSectionChange={(next) => setAdminSection(next === 'books' ? 'books' : 'blog')}
          />
        ) : (
          <>
        {loadError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {loadError}
          </div>
        )}

        {overview && (
          <>
            {/* KPI Summary Grid */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Pageviews ({overview.days}d)</span>
                  <Activity className="h-4 w-4 text-indigo-500" />
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white">
                  {overview.totals.pageviews.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {overview.totals.externalVisits.toLocaleString()} external search/referral arrivals
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Tool Runs Completed</span>
                  <BarChart3 className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white">
                  {overview.totals.completions.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {overview.totals.completionRate}% run-to-view completion rate
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Community Sentiment</span>
                  <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white">
                  {overview.totals.avgSiteRating > 0
                    ? `${overview.totals.avgSiteRating.toFixed(2)} / 5`
                    : 'No stars yet'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  👍 {overview.totals.totalLikes} · 👎 {overview.totals.totalDislikes} · 💬{' '}
                  {overview.totals.totalComments} comments
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Bedrock AI Budget Today</span>
                  <Cpu className="h-4 w-4 text-violet-500" />
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white">
                  ${overview.aiUsage.spentUsd.toFixed(3)}{' '}
                  <span className="text-xs font-semibold text-slate-400">
                    / ${overview.aiUsage.capUsd.toFixed(0)}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {overview.aiUsage.requestsToday.toLocaleString()} /{' '}
                  {overview.aiUsage.reqCap.toLocaleString()} AI calls today
                </p>
              </div>
            </section>

            {/* Daily Trend + Traffic Sources */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Daily Bar Trend */}
              <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Daily Traffic &amp; Tool Usage
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Indigo = pageviews, Emerald = completed tool actions
                    </p>
                  </div>
                </div>

                <div className="flex items-end gap-1.5 h-44 pt-4 border-b border-slate-200 dark:border-slate-800">
                  {overview.daily.map((d) => {
                    const pvHeight = Math.max(4, Math.round((d.pageviews / maxDailyViews) * 100));
                    const compHeight = Math.max(
                      d.completions > 0 ? 4 : 0,
                      Math.round((d.completions / maxDailyViews) * 100),
                    );
                    return (
                      <div
                        key={d.date}
                        title={`${d.date}: ${d.pageviews} views, ${d.completions} completions`}
                        className="flex-1 flex flex-col items-center justify-end h-full gap-0.5 group"
                      >
                        <div className="w-full flex items-end justify-center gap-0.5 h-full">
                          <div
                            style={{ height: `${pvHeight}%` }}
                            className="w-2/3 max-w-[14px] rounded-t bg-indigo-500/85 group-hover:bg-indigo-600 transition-all"
                          />
                          {compHeight > 0 && (
                            <div
                              style={{ height: `${compHeight}%` }}
                              className="w-1/3 max-w-[8px] rounded-t bg-emerald-500/90"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-400">
                  <span>{overview.daily[0]?.date}</span>
                  <span>{overview.daily[Math.floor(overview.daily.length / 2)]?.date}</span>
                  <span>{overview.daily[overview.daily.length - 1]?.date}</span>
                </div>
              </div>

              {/* Traffic Sources Breakdown */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Where Traffic Comes From
                  </h2>
                  <Globe className="h-4 w-4 text-indigo-500" />
                </div>

                {overview.channels.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Waiting for incoming visitor events.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {overview.channels.map((ch) => {
                      const pct = Math.max(4, Math.round((ch.visits / maxChannelVisits) * 100));
                      return (
                        <li key={ch.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate pr-2">
                              {ch.label}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white shrink-0">
                              {ch.visits.toLocaleString()}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full rounded-full bg-indigo-500"
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>

            {/* Referrers, Countries, Subdomains & Devices */}
            <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Top Referrers &amp; UTMs
                </h2>
                {overview.referrers.length === 0 && overview.utmSources.length === 0 ? (
                  <p className="text-xs text-slate-500">No external referrers recorded yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {overview.referrers.slice(0, 8).map((ref) => (
                      <div key={ref.domain} className="flex items-center justify-between">
                        <span className="text-slate-700 dark:text-slate-300 truncate pr-2">
                          {ref.domain}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">{ref.visits}</span>
                      </div>
                    ))}
                    {overview.utmSources.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          UTM Sources
                        </p>
                        {overview.utmSources.slice(0, 5).map((u) => (
                          <div key={u.source} className="flex items-center justify-between">
                            <span className="text-indigo-600 dark:text-indigo-400">
                              utm_source={u.source}
                            </span>
                            <span className="font-bold">{u.visits}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Top Subdomains &amp; Hosts
                </h2>
                {overview.hosts.length === 0 ? (
                  <p className="text-xs text-slate-500">No hosts tracked yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {overview.hosts.slice(0, 8).map((h) => (
                      <div key={h.host} className="flex items-center justify-between">
                        <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate pr-2">
                          {h.host}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">{h.visits}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Countries &amp; Devices
                </h2>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Desktop</p>
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      {Math.round((overview.devices.desktop / totalDevices) * 100)}%
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Mobile</p>
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      {Math.round((overview.devices.mobile / totalDevices) * 100)}%
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-2.5">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Tablet</p>
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      {Math.round((overview.devices.tablet / totalDevices) * 100)}%
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  {overview.countries.slice(0, 6).map((c) => (
                    <div key={c.code} className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {c.code === 'XX' ? 'Unknown / VPN' : c.code}
                      </span>
                      <span className="font-bold">{c.visits}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Tool Rankings Table */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setToolTab('popular')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      toolTab === 'popular'
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Most Used ({overview.topTools.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolTab('rated')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      toolTab === 'rated'
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Top Rated ({overview.topRatedTools.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolTab('attention')}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      toolTab === 'attention'
                        ? 'bg-amber-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Needs Attention ({overview.needsAttentionTools.length})</span>
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={toolQuery}
                    onChange={(e) => setToolQuery(e.target.value)}
                    aria-label="Filter tools"
                    placeholder="Filter tools by name or ID..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {displayedToolRows.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No matching tool activity recorded in this window yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-2.5 pr-3">Tool</th>
                        <th className="py-2.5 px-3 text-right">Views</th>
                        <th className="py-2.5 px-3 text-right">Runs</th>
                        <th className="py-2.5 px-3 text-right">Rating</th>
                        <th className="py-2.5 px-3 text-right">👍 / 👎</th>
                        <th className="py-2.5 pl-3 text-right">Comments</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {displayedToolRows.map((row) => (
                        <tr key={row.toolId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td className="py-2.5 pr-3">
                            <Link
                              href={`/tools/${row.toolId}`}
                              className="inline-flex items-center gap-1 font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400"
                            >
                              <span>{row.toolName}</span>
                              <ExternalLink className="h-3 w-3 opacity-60" />
                            </Link>
                            <p className="text-[10px] text-slate-400 font-mono">{row.toolId}</p>
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold">{row.views}</td>
                          <td className="py-2.5 px-3 text-right">
                            <span className="font-semibold">{row.completions}</span>
                            {row.views > 0 && (
                              <span className="ml-1 text-[10px] text-slate-400">
                                ({row.completionRate}%)
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {row.starCount > 0 ? (
                              <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {row.avgRating.toFixed(1)} ({row.starCount})
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <span className="inline-flex items-center gap-2">
                              <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                                <ThumbsUp className="h-3 w-3" />
                                {row.likes}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400 font-semibold">
                                <ThumbsDown className="h-3 w-3" />
                                {row.dislikes}
                              </span>
                            </span>
                          </td>
                          <td className="py-2.5 pl-3 text-right font-semibold">{row.commentCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Comment Moderation + Feedback Queue */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Recent Tool Comments
                  </h2>
                  <MessageSquare className="h-4 w-4 text-indigo-500" />
                </div>

                {overview.recentComments.length === 0 ? (
                  <p className="text-xs text-slate-500">No community comments submitted yet.</p>
                ) : (
                  <ul className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {overview.recentComments.map((c) => (
                      <li
                        key={c.id}
                        className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2 text-xs">
                          <div>
                            <Link
                              href={`/tools/${c.toolId}`}
                              className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                            >
                              {c.toolName}
                            </Link>
                            <span className="ml-2 text-slate-500">
                              by <strong className="text-slate-700 dark:text-slate-300">{c.author}</strong> ·{' '}
                              {c.createdAt.slice(0, 10)}
                            </span>
                            {c.status !== 'published' && (
                              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                {c.status === 'pending' ? 'Waiting for approval' : 'Hidden'}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={moderatingId === c.id}
                              onClick={() =>
                                void handleModerate(
                                  c.toolId,
                                  c.id,
                                  c.status === 'published' ? 'hide' : 'publish',
                                )
                              }
                              aria-label={c.status === 'published' ? 'Hide comment' : 'Publish comment'}
                              className="rounded-lg border border-slate-200 dark:border-slate-700 p-1 text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 cursor-pointer"
                            >
                              {c.status !== 'published' ? (
                                <Eye className="h-3.5 w-3.5" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={moderatingId === c.id}
                              onClick={() => void handleModerate(c.toolId, c.id, 'delete')}
                              aria-label="Delete comment"
                              className="rounded-lg border border-rose-200 dark:border-rose-900 p-1 text-rose-600 hover:bg-rose-100 dark:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line">
                          {c.body}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  User Feedback &amp; Tool Requests
                </h2>
                {overview.recentFeedback.length === 0 ? (
                  <p className="text-xs text-slate-500">No feedback tickets recorded yet.</p>
                ) : (
                  <ul className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {overview.recentFeedback.map((fb) => (
                      <li
                        key={fb.feedbackId}
                        className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold uppercase tracking-wider text-[10px] text-indigo-600 dark:text-indigo-400">
                            {fb.type} · {fb.toolId}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {fb.createdAt.slice(0, 10)}
                          </span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300">{fb.message}</p>
                        {fb.email && (
                          <p className="text-[11px] text-slate-500">Contact: {fb.email}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
          </>
        )}
      </div>
    </main>
  );
}
