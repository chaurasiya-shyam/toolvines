import Link from 'next/link';
import {
  ArrowRight,
  Headset,
  Lock,
  Download,
  ShieldCheck,
  Sparkles,
  Smartphone,
  Zap,
} from 'lucide-react';
import { ToolCard } from '@/components/tool-card';
import { categories, homeFeatures, homeSteps, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getAbsoluteUrl, getCategoryLink, getToolLink } from '@/lib/site-url';
import { QuickAccessDashboard } from '@/components/QuickAccessDashboard';
import { getDailyCuriosity } from '@/lib/catalog/daily-curiosity';
import { HomepageSearch } from '@/components/HomepageSearch';
import { SocialProofBanner } from '@/components/sections/SocialProofBanner';
import { TestimonialsSection } from '@/components/sections/TestimonialsSection';
import { CategoryIcon } from '@/components/ui/CategoryIcon';

const featureIconMap = {
  zap: Zap,
  shield: ShieldCheck,
  gem: Sparkles,
  smartphone: Smartphone,
  sparkles: Sparkles,
  support: Headset,
};

// Per-feature card accent colors (border-left stripe + icon bg + text)
const featureToneMap: Record<string, { border: string; iconBg: string; label: string; labelText: string }> = {
  zap:        { border: 'border-l-indigo-500',  iconBg: 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400',   label: 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/40', labelText: 'Fast' },
  shield:     { border: 'border-l-emerald-500', iconBg: 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400', label: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/40', labelText: 'Private' },
  gem:        { border: 'border-l-teal-500',    iconBg: 'bg-teal-100 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400',           label: 'bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 border-teal-100 dark:border-teal-900/40', labelText: 'Consistent' },
  smartphone: { border: 'border-l-cyan-500',    iconBg: 'bg-cyan-100 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400',           label: 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-700 dark:text-cyan-400 border-cyan-100 dark:border-cyan-900/40', labelText: 'Mobile' },
  sparkles:   { border: 'border-l-violet-500',  iconBg: 'bg-violet-100 dark:bg-violet-950/40 text-violet-700 dark:text-violet-400',   label: 'bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-400 border-violet-100 dark:border-violet-900/40', labelText: 'Focused' },
  support:    { border: 'border-l-amber-500',   iconBg: 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400',       label: 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-400 border-amber-100 dark:border-amber-900/40', labelText: 'Improving' },
};

export default function Home() {
  const dailyCuriosity = getDailyCuriosity();
  const accessibleTools = tools.filter((tool) => isToolAccessible(tool) && tool.categoryId !== 'ai-tools');
  const roundedToolCount = Math.floor(accessibleTools.length / 10) * 10;
  const coreCategories = categories.filter((c) => c.isCore !== false);

  const popularToolIds = [
    'pdf-merger',
    'pdf-compressor',
    'image-compressor',
    'image-resizer',
    'image-cropper',
    'pdf-splitter',
    'age-calculator',
    'birthday-universe-explorer',
  ];

  const popularTools = popularToolIds
    .map((id) => accessibleTools.find((tool) => tool.id === id))
    .filter((tool): tool is typeof tools[number] => !!tool);

  return (
    <main data-testid="main-content" className="min-h-screen">
      {/* ═══════════════════════════════════════════════════════
          HERO — animated gradient bg, gradient headline, trust bar
          ═══════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:px-6 sm:pt-20 lg:px-8 lg:pb-24 [background-image:radial-gradient(#e2e8f0_1px,transparent_1px)] dark:[background-image:radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] bg-slate-50/20 dark:bg-slate-950/10">
        {/* Animated gradient orbs */}
        <div className="pointer-events-none absolute -left-32 -top-8 h-96 w-96 rounded-full bg-indigo-500/20 blur-[80px] animate-float" />
        <div className="pointer-events-none absolute -right-24 top-16 h-80 w-80 rounded-full bg-violet-400/25 blur-[70px] animate-float" style={{ animationDelay: '1.5s' }} />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-cyan-400/20 blur-[60px] animate-float" style={{ animationDelay: '3s' }} />
        <div className="pointer-events-none absolute right-1/4 top-1/2 h-48 w-48 rounded-full bg-pink-400/15 blur-[50px] animate-float" style={{ animationDelay: '2s' }} />

        <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          {/* Left: headline + CTA */}
          <div>
            {/* Badge row */}
            <div className="mb-6 flex flex-wrap gap-2 animate-fade-in select-none">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                🛡️ 100% Client-Side Privacy-First Tools
              </span>
            </div>

            {/* Headline with gradient text */}
            <h1 className="max-w-2xl text-3xl font-black leading-[1.15] tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
              Free Online Tools for{' '}
              <span className="gradient-text">PDFs, Images</span>{', '}
              Documents &amp; More
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-400 sm:text-lg font-medium">
              Powerful browser-based utilities for images, PDFs, documents, developers, and daily productivity —
              <strong className="text-indigo-650 dark:text-indigo-400"> fast, private, no sign-up.</strong>
            </p>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={getAbsoluteUrl('/tools')}
                className="tv-btn-primary h-12 px-7 text-sm rounded-xl shadow-lg shadow-indigo-500/30"
                style={{ animation: 'tv-pulse-glow 3s ease-in-out infinite' }}
              >
                Explore All Tools
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={getAbsoluteUrl('/categories')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm px-7 h-12 text-sm font-semibold text-slate-700 dark:text-slate-350 transition-all hover:border-indigo-300 hover:text-indigo-750 hover:bg-indigo-50/50 dark:hover:border-indigo-700 dark:hover:text-indigo-400"
              >
                Browse Categories
              </Link>
            </div>

            {/* Stats counter bar */}
            <div className="mt-7 grid max-w-sm grid-cols-3 gap-3 rounded-2xl border border-slate-200/85 dark:border-slate-800/85 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm p-4 shadow-xs">
              <div className="text-center">
                <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{roundedToolCount}+</p>
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Free tools</p>
              </div>
              <div className="border-x border-slate-200/80 dark:border-slate-800/80 text-center">
                <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{coreCategories.length}</p>
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Categories</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">100%</p>
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Local Speed</p>
              </div>
            </div>
          </div>

          {/* Right: Search card */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)] sm:p-7">
            {/* Category quick-access pills */}
            <div className="mb-5 flex flex-wrap gap-2 select-none">
              {[
                { id: 'pdf-tools', label: 'PDF', color: 'hover:bg-red-50 hover:text-red-700 hover:border-red-300 dark:hover:bg-red-950/20 dark:hover:text-red-400' },
                { id: 'image-tools', label: 'Image', color: 'hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 dark:hover:bg-emerald-950/20 dark:hover:text-emerald-400' },
                { id: 'ai-tools', label: 'AI', color: 'hover:bg-violet-50 hover:text-violet-700 hover:border-violet-300 dark:hover:bg-violet-950/20 dark:hover:text-violet-400' },
                { id: 'calculators', label: 'Calculators', color: 'hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300 dark:hover:bg-amber-950/20 dark:hover:text-amber-400' },
                { id: 'developer-tools', label: 'Dev', color: 'hover:bg-cyan-50 hover:text-cyan-700 hover:border-cyan-300 dark:hover:bg-cyan-950/20 dark:hover:text-cyan-400' },
                { id: 'document-tools', label: 'Docs', color: 'hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 dark:hover:bg-blue-950/20 dark:hover:text-blue-400' },
              ].map((cat) => (
                <Link
                  key={cat.id}
                  href={getCategoryLink(cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-350 transition-all ${cat.color}`}
                >
                  <CategoryIcon categoryId={cat.id} size="xs" />
                  {cat.label}
                </Link>
              ))}
            </div>

            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Find a tool quickly</p>
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">No sign-up required</p>
            </div>
            <HomepageSearch />
            <div className="mt-5">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2.5">🔥 Trending:</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { name: 'Age Calculator', id: 'age-calculator' },
                  { name: 'PDF Merger', id: 'pdf-merger' },
                  { name: 'Image Compressor', id: 'image-compressor' },
                  { name: 'Case Converter', id: 'case-converter' },
                  { name: 'Base64 Decoder', id: 'base64-decoder' },
                  { name: 'JSON Formatter', id: 'json-formatter' },
                  { name: 'Word Counter', id: 'word-counter-pro' },
                  { name: 'QR Code Generator', id: 'qr-code-generator' },
                ].map((tag) => (
                  <Link
                    key={tag.name}
                    href={getToolLink(tag.id)}
                    className="inline-flex items-center rounded-lg bg-slate-50 dark:bg-slate-950 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-800 hover:border-indigo-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition"
                  >
                    {tag.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof Bar */}
      <SocialProofBanner />

      {/* ═══════════════════════════════════════════════════════
          CATEGORIES GRID — vibrant per-category color cards
          ═══════════════════════════════════════════════════════ */}
      <section className="px-4 py-16 sm:py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-3">
                🏷️ Tool Categories
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Browse by Category
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Every tool organized by what it does — click to explore.</p>
            </div>
            <Link href={getAbsoluteUrl('/categories')} className="text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 flex items-center gap-1.5 shrink-0 group">
              View all 18 categories
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {([
              { id: 'pdf-tools',        gradient: 'from-red-50 to-rose-100 dark:from-red-950/30 dark:to-rose-950/20',           border: 'border-red-200 dark:border-red-900/40 hover:border-red-300',         accent: 'text-red-600 dark:text-red-400',         arrowAccent: 'text-red-500 dark:text-red-400' },
              { id: 'image-tools',      gradient: 'from-emerald-50 to-teal-100 dark:from-emerald-950/30 dark:to-teal-950/20',   border: 'border-emerald-200 dark:border-emerald-900/40 hover:border-emerald-300', accent: 'text-emerald-600 dark:text-emerald-400', arrowAccent: 'text-emerald-500 dark:text-emerald-400' },
              { id: 'ai-tools',         gradient: 'from-violet-50 to-purple-100 dark:from-violet-950/30 dark:to-purple-950/20', border: 'border-violet-200 dark:border-violet-900/40 hover:border-violet-300',   accent: 'text-violet-600 dark:text-violet-400',   arrowAccent: 'text-violet-500 dark:text-violet-400' },
              { id: 'calculators',      gradient: 'from-amber-50 to-yellow-100 dark:from-amber-950/30 dark:to-yellow-950/20',   border: 'border-amber-200 dark:border-amber-900/40 hover:border-amber-300',     accent: 'text-amber-600 dark:text-amber-400',     arrowAccent: 'text-amber-500 dark:text-amber-400' },
              { id: 'developer-tools',  gradient: 'from-cyan-50 to-sky-100 dark:from-cyan-950/30 dark:to-sky-950/20',           border: 'border-cyan-200 dark:border-cyan-900/40 hover:border-cyan-300',       accent: 'text-cyan-600 dark:text-cyan-400',       arrowAccent: 'text-cyan-500 dark:text-cyan-400' },
              { id: 'document-tools',   gradient: 'from-blue-50 to-indigo-100 dark:from-blue-950/30 dark:to-indigo-950/20',     border: 'border-blue-200 dark:border-blue-900/40 hover:border-blue-300',       accent: 'text-blue-600 dark:text-blue-400',       arrowAccent: 'text-blue-500 dark:text-blue-400' },
              { id: 'finance-calculators', gradient: 'from-green-50 to-emerald-100 dark:from-green-950/30 dark:to-emerald-950/20', border: 'border-green-200 dark:border-green-900/40 hover:border-green-300',   accent: 'text-green-700 dark:text-green-400',     arrowAccent: 'text-green-600 dark:text-green-400' },
              { id: 'design-studio',    gradient: 'from-pink-50 to-rose-100 dark:from-pink-950/30 dark:to-rose-950/20',         border: 'border-pink-200 dark:border-pink-900/40 hover:border-pink-300',       accent: 'text-pink-600 dark:text-pink-400',       arrowAccent: 'text-pink-500 dark:text-pink-400' },
              { id: 'annotation-tools', gradient: 'from-purple-50 to-fuchsia-100 dark:from-purple-950/30 dark:to-fuchsia-950/20', border: 'border-purple-200 dark:border-purple-900/40 hover:border-purple-300', accent: 'text-purple-600 dark:text-purple-400', arrowAccent: 'text-purple-500 dark:text-purple-400' },
              { id: 'space-astronomy-tools', gradient: 'from-indigo-50 to-slate-100 dark:from-indigo-950/30 dark:to-slate-950/20', border: 'border-indigo-200 dark:border-indigo-900/40 hover:border-indigo-300', accent: 'text-indigo-600 dark:text-indigo-400', arrowAccent: 'text-indigo-500 dark:text-indigo-400' },
              { id: 'earth-simulation-tools', gradient: 'from-teal-50 to-cyan-100 dark:from-teal-950/30 dark:to-cyan-950/20', border: 'border-teal-200 dark:border-teal-900/40 hover:border-teal-300',       accent: 'text-teal-600 dark:text-teal-400',       arrowAccent: 'text-teal-500 dark:text-teal-400' },
              { id: 'utilities',        gradient: 'from-slate-50 to-indigo-100/40 dark:from-slate-900/30 dark:to-indigo-950/10', border: 'border-slate-250 dark:border-slate-800 hover:border-indigo-400',   accent: 'text-slate-700 dark:text-slate-300',     arrowAccent: 'text-indigo-600 dark:text-indigo-400' },
            ] as const).map(({ id, gradient, border, accent, arrowAccent }) => {
              const category = coreCategories.find((c) => c.id === id);
              if (!category) return null;
              const toolCount = accessibleTools.filter((t) => t.categoryId === id).length;
              return (
                <Link
                  key={id}
                  href={getCategoryLink(id)}
                  className={`relative flex flex-col justify-between p-5 rounded-2xl border bg-gradient-to-br shadow-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-300 group overflow-hidden min-h-[148px] ${gradient} ${border}`}
                >
                  <div>
                    <div className="group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300 w-fit">
                      <CategoryIcon categoryId={id} size="lg" />
                    </div>
                    <h3 className={`mt-3.5 text-sm font-black leading-tight transition-colors ${accent}`}>
                      {category.name}
                    </h3>
                    {toolCount > 0 && (
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{toolCount} tools</p>
                    )}
                  </div>
                  <span className={`mt-4 text-xs font-bold flex items-center gap-1 transition-all group-hover:gap-1.5 ${arrowAccent}`}>
                    Explore <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <QuickAccessDashboard />

      {/* Daily Curiosity Section */}
      <section className="px-4 py-8 sm:px-6 lg:px-8 bg-slate-50/10 dark:bg-slate-900/5">
        <div className="mx-auto max-w-7xl">
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800/80 bg-gradient-to-br from-indigo-50/40 via-white to-violet-50/30 dark:from-indigo-950/20 dark:via-slate-900 dark:to-violet-950/20 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-all duration-300">
            {/* Ambient subtle glow element */}
            <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl" />
            <div className="pointer-events-none absolute -left-20 -bottom-20 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />

            <div className="space-y-3 flex-1 min-w-0 z-10">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-indigo-100/30 dark:border-indigo-900/20">
                  {dailyCuriosity.badge}
                </span>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500 animate-pulse" /> Daily Curiosity
                </span>
              </div>
              <p className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 dark:text-white leading-snug">
                {dailyCuriosity.question}
              </p>
              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-350 leading-relaxed max-w-4xl flex items-start gap-3 bg-white/70 dark:bg-slate-950/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-850/80 shadow-2xs">
                <span className="text-xl leading-none shrink-0 bg-indigo-50 dark:bg-indigo-950/50 p-1.5 rounded-xl border border-indigo-100/40 dark:border-indigo-900/30" aria-hidden="true">
                  {dailyCuriosity.icon}
                </span>
                <span className="mt-1 font-medium">{dailyCuriosity.fact}</span>
              </div>
            </div>
            <Link
              href={getToolLink(dailyCuriosity.toolId)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-650 px-5.5 py-3 text-xs font-black text-white hover:bg-indigo-700 transition-all shadow-md shadow-indigo-600/10 self-stretch md:self-auto cursor-pointer shrink-0 z-10 hover:-translate-y-0.5 hover:shadow-indigo-500/20"
            >
              {dailyCuriosity.ctaText}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Tool Directories — category-accented cards */}
      <section className="px-4 py-16 sm:py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="text-center max-w-3xl mx-auto">
            <span className="inline-flex items-center rounded-full bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-100 dark:border-cyan-900/50 px-3 py-1 text-xs font-bold text-cyan-700 dark:text-cyan-400 mb-3">
              ⚡ Quick Access
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight sm:text-3xl">
              Jump to a Tool Category
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Every tool runs 100% in your browser — no uploads, no accounts.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {/* PDF Tools */}
            <div className="group rounded-2xl border-l-4 border-l-red-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
              <div className="space-y-3">
                <div className="w-fit">
                  <CategoryIcon categoryId="pdf-tools" size="md" />
                </div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">PDF Tools</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Merge, split, compress and convert PDF documents locally.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-400 space-y-0.5 pt-1">
                  <li><Link href={getAbsoluteUrl('/tools/pdf-compressor')} className="hover:text-red-700 dark:hover:text-red-400 inline-flex items-center gap-1 py-1.5 transition">→ Compress PDF</Link></li>
                  <li><Link href={getAbsoluteUrl('/tools/pdf-merger')} className="hover:text-red-700 dark:hover:text-red-400 inline-flex items-center gap-1 py-1.5 transition">→ Merge PDF</Link></li>
                  <li><Link href={getAbsoluteUrl('/tools/pdf-splitter')} className="hover:text-red-700 dark:hover:text-red-400 inline-flex items-center gap-1 py-1.5 transition">→ Split PDF</Link></li>
                </ul>
              </div>
              <Link href={getCategoryLink('pdf-tools')} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-red-700 dark:text-red-400 hover:text-red-800">
                All PDF Tools <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Image Tools */}
            <div className="group rounded-2xl border-l-4 border-l-emerald-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
              <div className="space-y-3">
                <div className="w-fit">
                  <CategoryIcon categoryId="image-tools" size="md" />
                </div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Image Tools</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Resize, crop, convert and compress images in your browser.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-400 space-y-0.5 pt-1">
                  <li><Link href={getAbsoluteUrl('/tools/universal-image-converter')} className="hover:text-emerald-700 dark:hover:text-emerald-400 inline-flex items-center gap-1 py-1.5 transition">→ Image Converter</Link></li>
                  <li><Link href={getAbsoluteUrl('/tools/image-resizer')} className="hover:text-emerald-700 dark:hover:text-emerald-400 inline-flex items-center gap-1 py-1.5 transition">→ Image Resizer</Link></li>
                  <li><Link href={getAbsoluteUrl('/tools/image-cropper')} className="hover:text-emerald-700 dark:hover:text-emerald-400 inline-flex items-center gap-1 py-1.5 transition">→ Image Cropper</Link></li>
                </ul>
              </div>
              <Link href={getCategoryLink('image-tools')} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800">
                All Image Tools <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Calculators */}
            <div className="group rounded-2xl border-l-4 border-l-amber-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
              <div className="space-y-3">
                <div className="w-fit">
                  <CategoryIcon categoryId="calculators" size="md" />
                </div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Calculators</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Calculate age, EMI, GST, interest and more with instant results.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-400 space-y-0.5 pt-1">
                  <li><Link href={getAbsoluteUrl('/tools/age-calculator')} className="hover:text-amber-800 dark:hover:text-amber-400 inline-flex items-center gap-1 py-1.5 transition">→ Age Calculator</Link></li>
                  <li><Link href={getAbsoluteUrl('/tools/emi-calculator')} className="hover:text-amber-800 dark:hover:text-amber-400 inline-flex items-center gap-1 py-1.5 transition">→ EMI Calculator</Link></li>
                  <li><Link href={getAbsoluteUrl('/tools/gst-calculator')} className="hover:text-amber-800 dark:hover:text-amber-400 inline-flex items-center gap-1 py-1.5 transition">→ GST Calculator</Link></li>
                </ul>
              </div>
              <Link href={getCategoryLink('calculators')} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-amber-400 hover:text-amber-900">
                All Calculators <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Developer Tools */}
            <div className="group rounded-2xl border-l-4 border-l-cyan-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
              <div className="space-y-3">
                <div className="w-fit">
                  <CategoryIcon categoryId="developer-tools" size="md" />
                </div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Developer Tools</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Format JSON, encode Base64, generate UUIDs and more.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-400 space-y-0.5 pt-1">
                  <li><Link href={getAbsoluteUrl('/tools/json-formatter')} className="hover:text-cyan-700 dark:hover:text-cyan-400 inline-flex items-center gap-1 py-1.5 transition">→ JSON Formatter</Link></li>
                  <li><Link href={getAbsoluteUrl('/tools/base64-decoder')} className="hover:text-cyan-700 dark:hover:text-cyan-400 inline-flex items-center gap-1 py-1.5 transition">→ Base64 Encoder</Link></li>
                  <li><Link href={getAbsoluteUrl('/tools/uuid-generator')} className="hover:text-cyan-700 dark:hover:text-cyan-400 inline-flex items-center gap-1 py-1.5 transition">→ UUID Generator</Link></li>
                </ul>
              </div>
              <Link href={getCategoryLink('developer-tools')} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-cyan-700 dark:text-cyan-400 hover:text-cyan-800">
                All Dev Tools <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Annotation Tools */}
            <div className="group rounded-2xl border-l-4 border-l-purple-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
              <div className="space-y-3">
                <div className="w-fit">
                  <CategoryIcon categoryId="annotation-tools" size="md" />
                </div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">Annotation Tools</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Draw, label and export ML datasets from your browser.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-400 space-y-0.5 pt-1">
                  <li><Link href={getAbsoluteUrl('/tools/annotation-viewer')} className="hover:text-purple-700 dark:hover:text-purple-400 inline-flex items-center gap-1 py-1.5 transition">→ Annotation Tool</Link></li>
                  <li><span className="text-slate-500 dark:text-slate-500 py-1.5 inline-flex">→ COCO Dataset Builder</span></li>
                  <li><span className="text-slate-500 dark:text-slate-500 py-1.5 inline-flex">→ YOLO &amp; LabelMe Export</span></li>
                </ul>
              </div>
              <Link href={getCategoryLink('annotation-tools')} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-purple-700 dark:text-purple-400 hover:text-purple-800">
                All Annotation Tools <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-orange-50 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-900/50 px-3 py-1 text-xs font-bold text-orange-700 dark:text-orange-400 mb-3">
                🔥 Most Popular
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Popular Productivity Tools
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Reliable favorites used for everyday tasks — no sign-up needed.</p>
            </div>
            <Link href={getAbsoluteUrl('/tools')} className="text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1.5 group shrink-0">
              View all tools
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popularTools.map((tool) => (
              <ToolCard key={tool.id} {...tool} />
            ))}
          </div>
        </div>
      </section>

      {/* WHY TOOLVINES — premium left-accented feature cards */}
      <section className="bg-slate-50/50 dark:bg-slate-900/20 px-4 py-16 sm:py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/50 px-3.5 py-1.5 text-xs font-bold text-teal-700 dark:text-teal-400 mb-3">
              ✨ Why ToolVines
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Why Teams Choose ToolVines
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Built for practical workflows — clear controls, responsive layouts, and privacy-first product decisions.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {homeFeatures.map((feature) => {
              const Icon = featureIconMap[feature.icon];
              const tone = featureToneMap[feature.icon];
              return (
                <article
                  key={feature.title}
                  className={`group flex gap-4 rounded-2xl border border-l-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${tone?.border ?? 'border-l-indigo-500'}`}
                >
                  <div className={`shrink-0 flex h-11 w-11 items-center justify-center rounded-xl shadow-xs transition-transform duration-300 group-hover:scale-110 ${tone?.iconBg ?? 'bg-indigo-100 text-indigo-600'}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{feature.title}</h3>
                      <span className={`hidden sm:inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${tone?.label ?? ''}`}>
                        {tone?.labelText ?? ''}
                      </span>
                    </div>
                    <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{feature.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — numbered steps with connecting flow */}
      <section className="px-4 py-16 sm:py-20 sm:px-6 lg:px-8 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-3">
              💡 How It Works
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Simple 4-Step Workflow
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Open a tool, use it immediately — no extra clicks, no accounts required.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {homeSteps.map((step, index) => {
              const stepConfig = [
                { gradient: 'from-indigo-500 to-violet-500', shadow: 'shadow-indigo-500/25', border: 'border-indigo-100 dark:border-indigo-900/40 hover:border-indigo-200', iconLabel: '🔍', bg: 'bg-indigo-50/50 dark:bg-indigo-950/10' },
                { gradient: 'from-emerald-500 to-teal-500',  shadow: 'shadow-emerald-500/25', border: 'border-emerald-100 dark:border-emerald-900/40 hover:border-emerald-200', iconLabel: '⚡', bg: 'bg-emerald-50/50 dark:bg-emerald-950/10' },
                { gradient: 'from-amber-500 to-orange-500',  shadow: 'shadow-amber-500/25',   border: 'border-amber-100 dark:border-amber-900/40 hover:border-amber-200', iconLabel: '⚙️', bg: 'bg-amber-50/50 dark:bg-amber-950/10' },
                { gradient: 'from-pink-500 to-rose-500',     shadow: 'shadow-pink-500/25',     border: 'border-pink-100 dark:border-pink-900/40 hover:border-pink-200', iconLabel: '⬇️', bg: 'bg-pink-50/50 dark:bg-pink-950/10' },
              ][index % 4];
              return (
                <article key={step.title} className={`group relative rounded-2xl border bg-white dark:bg-slate-900 p-6 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 ${stepConfig.border}`}>
                  {/* Step number badge */}
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-base font-black text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${stepConfig.gradient} ${stepConfig.shadow}`}>
                    {index + 1}
                  </div>
                  {/* Step index label */}
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Step {index + 1}</span>
                  <h3 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">{step.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{step.description}</p>
                  {/* Arrow connector (not on last) */}
                  {index < homeSteps.length - 1 && (
                    <ArrowRight className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 dark:text-slate-700 z-10" />
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How Browser-Local Processing Works */}
      <section className="bg-slate-50 dark:bg-slate-900/10 border-t border-slate-200 dark:border-slate-800 px-4 py-16 sm:py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-3">
              🔒 On-Device Privacy
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              How Browser-Local Processing Works
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Every file stays in your browser sandbox. Nothing is transmitted to our servers — ever.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Step 1 */}
            <div className="group relative rounded-2xl border-l-4 border-l-emerald-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
              <svg className="absolute top-5 right-5 h-8 w-12 text-slate-100 dark:text-slate-800 select-none" aria-hidden="true">
                <text x="100%" y="80%" textAnchor="end" className="fill-current font-sans font-black text-2xl">01</text>
              </svg>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 shadow-xs transition-transform duration-300 group-hover:scale-110">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">No Upload Pipelines</h3>
              <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                When you select a PDF or image, it is read into your browser&apos;s local memory. The file is never transmitted to our servers or hosted in external storage.
              </p>
            </div>

            {/* Step 2 */}
            <div className="group relative rounded-2xl border-l-4 border-l-indigo-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
              <svg className="absolute top-5 right-5 h-8 w-12 text-slate-100 dark:text-slate-800 select-none" aria-hidden="true">
                <text x="100%" y="80%" textAnchor="end" className="fill-current font-sans font-black text-2xl">02</text>
              </svg>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-750 dark:text-indigo-400 shadow-xs transition-transform duration-300 group-hover:scale-110">
                <Zap className="h-5 w-5" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Client-Side Computation</h3>
              <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Calculations, format conversions, and rendering are executed via client-side JavaScript and HTML5 canvas layers running in your local thread.
              </p>
            </div>

            {/* Step 3 */}
            <div className="group relative rounded-2xl border-l-4 border-l-amber-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
              <svg className="absolute top-5 right-5 h-8 w-12 text-slate-100 dark:text-slate-800 select-none" aria-hidden="true">
                <text x="100%" y="80%" textAnchor="end" className="fill-current font-sans font-black text-2xl">03</text>
              </svg>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-400 shadow-xs transition-transform duration-300 group-hover:scale-110">
                <Download className="h-5 w-5" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Direct Sandboxed Saving</h3>
              <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Outputs are converted into local data buffers and downloaded directly to your machine. No file logs, records, or cached buffers exist on our backend.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PDF Tools Comparison Block */}
      <section className="bg-white dark:bg-slate-950 border-y border-slate-200 dark:border-slate-800 px-4 py-16 sm:py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 px-3 py-1 text-xs font-bold text-red-700 dark:text-red-400 mb-3">
              📄 PDF Suite
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              PDF Tools at a Glance
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Compare features across our most-used browser-based PDF utilities.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-left text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900">
              <thead className="bg-slate-50 dark:bg-slate-950 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                <tr>
                  <th scope="col" className="px-6 py-4">Tool</th>
                  <th scope="col" className="px-6 py-4">Ideal Use Case</th>
                  <th scope="col" className="px-6 py-4">Output Formats</th>
                  <th scope="col" className="px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                <tr>
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">PDF Merger</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-400">Combining separate reports, invoices, or slides into a single document.</td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">PDF</td>
                  <td className="px-6 py-4">
                    <Link href={getAbsoluteUrl('/tools/pdf-merger')} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:underline">
                      Merge PDF →
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">PDF Splitter</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-400">Extracting specific page ranges or saving individual pages as standalone PDFs.</td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">PDF</td>
                  <td className="px-6 py-4">
                    <Link href={getAbsoluteUrl('/tools/pdf-splitter')} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:underline">
                      Split PDF →
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">PDF Compressor</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-400">Optimizing font and image rendering density to shrink PDF file sizes for email sharing.</td>
                  <td className="px-6 py-4 text-slate-500 dark:text-slate-400">PDF</td>
                  <td className="px-6 py-4">
                    <Link href={getAbsoluteUrl('/tools/pdf-compressor')} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:underline">
                      Compress PDF →
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Short Homepage FAQ */}
      <section className="px-4 py-16 sm:py-20 sm:px-6 lg:px-8 bg-slate-50/50 dark:bg-slate-900/10">
        <div className="mx-auto max-w-4xl">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/50 px-3 py-1 text-xs font-bold text-teal-700 dark:text-teal-400 mb-3">
              💡 Common Questions
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Clear answers about privacy, usage, and platform access.
            </p>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
            {[
              {
                q: 'How does ToolVines guarantee file privacy?',
                a: 'All processing runs directly in your local browser sandbox via client-side JavaScript. When you compress an image or edit a PDF, the file never leaves your device — no data is sent to our servers.',
              },
              {
                q: 'Will these tools add watermarks to my files?',
                a: 'Never. ToolVines does not add branding, logos, or watermarks to any output. All exported PDFs, images, and data files are saved completely clean.',
              },
              {
                q: 'Do I need to pay or create an account?',
                a: 'No sign-up, registration, or credit card is required. All core utilities are immediately available — free, without any usage limits.',
              },
              {
                q: 'Which file formats are supported?',
                a: 'ToolVines supports high-utility formats including PDF, JPG, PNG, WEBP, GIF, JSON, CSV, and ML dataset formats (YOLO, COCO, LabelMe).',
              },
            ].map(({ q, a }) => (
              <details key={q} className="group px-6 py-5 cursor-pointer">
                <summary className="list-none flex items-center justify-between gap-4">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 group-open:text-indigo-600 dark:group-open:text-indigo-400 transition-colors">{q}</span>
                  <span className="shrink-0 ml-auto text-slate-400 dark:text-slate-600 group-open:rotate-45 transition-transform duration-200 text-lg leading-none">+</span>
                </summary>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* User Testimonials Section */}
      <TestimonialsSection />

      {/* Final CTA — premium gradient, dual action buttons */}
      <section className="relative overflow-hidden border-t border-slate-200 dark:border-slate-800 px-4 py-20 sm:px-6 lg:px-8">
        {/* Soft gradient orbs */}
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-indigo-500/10 blur-[80px]" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-violet-500/10 blur-[80px]" />
        <div className="mx-auto max-w-3xl text-center relative">
          <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-5">
            🚀 Free. Forever. No account needed.
          </span>
          <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl leading-[1.15]">
            Everything you need.{' '}
            <span className="gradient-text">Browser-only.</span>{' '}Zero compromise.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-400">
            ToolVines gives you 300+ professional-grade tools across PDF, image, calculator, developer, and AI categories — all running privately in your browser.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={getAbsoluteUrl('/tools')}
              className="tv-btn-primary h-12 px-8 text-sm rounded-xl shadow-lg shadow-indigo-500/30 w-full sm:w-auto"
            >
              Explore All Tools
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={getAbsoluteUrl('/categories')}
              className="inline-flex items-center justify-center gap-2 h-12 px-8 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-300 hover:text-indigo-700 dark:hover:border-indigo-700 dark:hover:text-indigo-400 transition-all w-full sm:w-auto"
            >
              Browse by Category
            </Link>
          </div>
          <p className="mt-6 text-xs font-semibold text-slate-400 dark:text-slate-500">
            🔒 100% client-side · Zero uploads · No watermarks · Always free
          </p>
        </div>
      </section>
    </main>
  );
}
