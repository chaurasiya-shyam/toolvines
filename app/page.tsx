import type { Metadata } from 'next';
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
import { HeroStatsBar } from '@/components/sections/HeroStatsBar';
import { WindFloatingPages } from '@/components/sections/WindFloatingPages';
import { AINetworkBg } from '@/components/ui/ai-network-bg';
import { Hero3DCanvas } from '@/components/hero/Hero3DCanvas';
import { Card3DTilt } from '@/components/effects/Card3DTilt';

export const metadata: Metadata = {
  title: 'ToolVines: Free Online PDF, Image, Developer & Productivity Tools',
  description:
    'ToolVines provides 100% free, private online tools for PDFs, image compression, developer utilities, calculators, and document conversions. No sign-up required.',
  keywords: [
    'ToolVines',
    'Tool Vines',
    'toolvines.com',
    'free online tools',
    'free PDF tools',
    'free image compressor',
    'image resizer online',
    'developer tools online',
    'age calculator',
    'privacy-first browser tools',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'ToolVines: Free Online PDF, Image, Developer & Productivity Tools',
    description:
      'Fast, private, client-side online tools for images, PDFs, developers, and calculations. Zero file uploads to servers.',
    url: 'https://www.toolvines.com',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: 'https://www.toolvines.com/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ToolVines — Free Online Tools Suite',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ToolVines: Free Online PDF, Image, Developer & Productivity Tools',
    description:
      'Fast, private, client-side online tools for images, PDFs, developers, and calculations. Zero file uploads to servers.',
    images: ['https://www.toolvines.com/og-image.png'],
  },
};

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
  zap: { border: 'border-l-indigo-500', iconBg: 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400', label: 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/40', labelText: 'Fast' },
  shield: { border: 'border-l-emerald-500', iconBg: 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400', label: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/40', labelText: 'Private' },
  gem: { border: 'border-l-teal-500', iconBg: 'bg-teal-100 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400', label: 'bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 border-teal-100 dark:border-teal-900/40', labelText: 'Consistent' },
  smartphone: { border: 'border-l-cyan-500', iconBg: 'bg-cyan-100 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400', label: 'bg-cyan-50 dark:bg-cyan-950/30 text-cyan-700 dark:text-cyan-400 border-cyan-100 dark:border-cyan-900/40', labelText: 'Mobile' },
  sparkles: { border: 'border-l-violet-500', iconBg: 'bg-violet-100 dark:bg-violet-950/40 text-violet-700 dark:text-violet-400', label: 'bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-400 border-violet-100 dark:border-violet-900/40', labelText: 'Focused' },
  support: { border: 'border-l-amber-500', iconBg: 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400', label: 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-400 border-amber-100 dark:border-amber-900/40', labelText: 'Improving' },
};

const CATEGORY_TOP_TOOLS: Record<string, string[]> = {
  'pdf-tools': ['Merge PDF', 'Split PDF', 'Compress PDF'],
  'image-tools': ['Compress', 'Resize', 'Convert'],
  'ai-tools': ['Text Prompts', 'Generators', 'AI Studio'],
  calculators: ['Age Calc', 'BMI Calc', 'GPA Calc'],
  'developer-tools': ['JSON Format', 'Base64', 'JWT Decode'],
  'document-tools': ['Word Counter', 'Case Convert', 'Text Diff'],
  'finance-calculators': ['EMI Calc', 'SIP Calc', 'GST Calc'],
  'design-studio': ['Biodata Maker', 'Resume Builder'],
  'annotation-tools': ['Image Markup', 'Draw & Note'],
  'space-astronomy-tools': ['Planet Scale', 'Orbit View'],
  'earth-simulation-tools': ['Geo Maps', 'Earth Sim'],
  utilities: ['Timestamp', 'World Clock', 'Timer'],
};

export default function Home() {
  const dailyCuriosity = getDailyCuriosity();
  const accessibleTools = tools.filter((tool) => isToolAccessible(tool));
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

  const homeFaqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How does ToolVines guarantee file privacy?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'All processing runs directly in your local browser sandbox via client-side JavaScript. When you compress an image or edit a PDF, the file never leaves your device — no data is sent to our servers.',
        },
      },
      {
        '@type': 'Question',
        name: 'Will these tools add watermarks to my files?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Never. ToolVines does not add branding, logos, or watermarks to any output. All exported PDFs, images, and data files are saved completely clean.',
        },
      },
      {
        '@type': 'Question',
        name: 'Do I need to pay or create an account?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No sign-up, registration, or credit card is required. All core utilities are immediately available — free, without any usage limits.',
        },
      },
      {
        '@type': 'Question',
        name: 'Which file formats are supported?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'ToolVines supports high-utility formats including PDF, JPG, PNG, WEBP, GIF, JSON, CSV, and ML dataset formats (YOLO, COCO, LabelMe).',
        },
      },
    ],
  };

  return (
    <main data-testid="main-content" className="relative min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqJsonLd) }}
      />
      {/* Animated wind-floating document icons across the full homepage background */}
      <WindFloatingPages />

      {/* ═══════════════════════════════════════════════════════
          HERO — animated gradient bg, gradient headline, trust bar
          ═══════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:px-6 sm:pt-20 lg:px-8 lg:pb-24 [background-image:radial-gradient(#e2e8f0_1px,transparent_1px)] dark:[background-image:radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] bg-slate-50/20 dark:bg-slate-950/10">

        {/* 3D Celestial Universe & Cosmic Shockwave Canvas */}
        <AINetworkBg />

        {/* Animated gradient orbs */}
        <div className="pointer-events-none absolute -left-32 -top-8 h-96 w-96 rounded-full bg-indigo-500/20 blur-[80px] animate-float" />
        <div className="pointer-events-none absolute -right-24 top-16 h-80 w-80 rounded-full bg-violet-400/25 blur-[70px] animate-float" style={{ animationDelay: '1.5s' }} />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-cyan-400/20 blur-[60px] animate-float" style={{ animationDelay: '3s' }} />
        <div className="pointer-events-none absolute right-1/4 top-1/2 h-48 w-48 rounded-full bg-pink-400/15 blur-[50px] animate-float" style={{ animationDelay: '2s' }} />

        <div className="relative z-10 mx-auto grid max-w-7xl gap-14 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          {/* Left: headline + CTA with continuous swinging pendulum feel */}
          <div className="space-y-4">
            {/* Badge row */}
            <div className="mb-6 flex flex-wrap gap-2 animate-fade-in select-none">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/60 px-3.5 py-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400 shadow-2xs hover:scale-105 transition-transform duration-300">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                100% Client-Side Privacy-First Tools
              </span>
            </div>

            {/* Hero Text with Subtle Pendulum Swinging Motion */}
            <div className="animate-hero-text-swing">
              <h1 className="max-w-2xl text-3xl font-black leading-[1.15] tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
                <span className="block text-indigo-650 dark:text-indigo-400 font-extrabold text-2xl sm:text-3xl lg:text-4xl mb-1 tracking-normal">
                  ToolVines:
                </span>
                100% Free Online{' '}
                <span className="gradient-text bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-purple-400 dark:to-cyan-400">PDF &amp; Image</span>{' '}
                Tools
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-400 sm:text-lg font-medium">
                Powerful browser-based utilities for images, PDFs, documents, developers, and daily productivity —
                <strong className="text-indigo-650 dark:text-indigo-400"> fast, private, no sign-up.</strong>
              </p>
            </div>

            {/* 3D Tactile CTA Buttons */}
            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center select-none">
              <Link
                href={getAbsoluteUrl('/tools')}
                className="group inline-flex items-center justify-center gap-2 rounded-xl font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-white border-2 border-[#1e1b4b] dark:border-[#a78bfa] shadow-[4px_4px_0px_0px_#1e1b4b] dark:shadow-[4px_4px_0px_0px_#312e81,0_0_20px_rgba(139,92,246,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#1e1b4b] dark:hover:shadow-[6px_6px_0px_0px_#312e81,0_0_28px_rgba(139,92,246,0.65)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#1e1b4b] dark:active:shadow-[1px_1px_0px_0px_#312e81] transition-all duration-150 h-12 px-7 text-sm"
              >
                <span>Explore All Tools</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href={getAbsoluteUrl('/categories')}
                className="inline-flex items-center justify-center gap-2 rounded-xl font-extrabold border-2 border-slate-700 dark:border-indigo-400 bg-gradient-to-b from-white/95 to-slate-100/80 dark:from-[#110c22]/95 dark:to-[#090615]/85 backdrop-blur-md text-slate-900 dark:text-white shadow-[4px_4px_0px_0px_#0f172a] dark:shadow-[4px_4px_0px_0px_#3730a3,0_0_20px_rgba(99,102,241,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-blue-600 dark:hover:border-indigo-300 hover:shadow-[6px_6px_0px_0px_#1e3a8a] dark:hover:shadow-[6px_6px_0px_0px_#3730a3,0_0_28px_rgba(99,102,241,0.6)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#0f172a] dark:active:shadow-[1px_1px_0px_0px_#3730a3] transition-all duration-150 h-12 px-7 text-sm"
              >
                Browse Categories
              </Link>
            </div>

            {/* Stats counter bar */}
            <HeroStatsBar toolCount={roundedToolCount} categoryCount={coreCategories.length} />
          </div>

          {/* Right: Search card */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-6 sm:p-8 pb-8 sm:pb-9 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)]">
            {/* Category quick-access pills with translucent glassmorphism & color-matched ambient shadows */}
            <div className="mb-5 flex flex-wrap gap-2.5 select-none">
              {[
                { id: 'pdf-tools', label: 'PDF', glass: 'tv-glass-pill tv-glass-pill-pdf' },
                { id: 'image-tools', label: 'Image', glass: 'tv-glass-pill tv-glass-pill-image' },
                { id: 'ai-tools', label: 'AI', glass: 'tv-glass-pill tv-glass-pill-ai' },
                { id: 'calculators', label: 'Calculators', glass: 'tv-glass-pill tv-glass-pill-calc' },
                { id: 'developer-tools', label: 'Dev', glass: 'tv-glass-pill tv-glass-pill-dev' },
                { id: 'document-tools', label: 'Docs', glass: 'tv-glass-pill tv-glass-pill-doc' },
              ].map((cat) => (
                <Link
                  key={cat.id}
                  href={getCategoryLink(cat.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-extrabold hover:scale-105 hover:-translate-y-0.5 ${cat.glass}`}
                >
                  <CategoryIcon categoryId={cat.id} size="xs" />
                  <span>{cat.label}</span>
                </Link>
              ))}
            </div>

            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Find a tool quickly</p>
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">No sign-up required</p>
            </div>
            <HomepageSearch />
            <div className="mt-6 pb-1">
              <p className="text-xs font-black tracking-tight text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-1.5">
                <span className="text-amber-500">🔥</span> Trending Tools:
              </p>
              <div className="flex flex-wrap gap-2 select-none">
                {[
                  { name: 'Age Calculator', id: 'age-calculator', glass: 'tv-glass-pill tv-glass-pill-calc' },
                  { name: 'PDF Merger', id: 'pdf-merger', glass: 'tv-glass-pill tv-glass-pill-pdf' },
                  { name: 'Image Compressor', id: 'image-compressor', glass: 'tv-glass-pill tv-glass-pill-image' },
                  { name: 'Case Converter', id: 'case-converter', glass: 'tv-glass-pill tv-glass-pill-doc' },
                  { name: 'Base64 Decoder', id: 'base64-decoder', glass: 'tv-glass-pill tv-glass-pill-dev' },
                  { name: 'JSON Formatter', id: 'json-formatter', glass: 'tv-glass-pill tv-glass-pill-dev' },
                  { name: 'Word Counter', id: 'word-counter-pro', glass: 'tv-glass-pill tv-glass-pill-doc' },
                  { name: 'QR Code Generator', id: 'qr-code-generator', glass: 'tv-glass-pill tv-glass-pill-ai' },
                ].map((tag) => (
                  <Link
                    key={tag.name}
                    href={getToolLink(tag.id)}
                    className={`inline-flex items-center rounded-xl px-2.5 py-1 text-[11px] font-extrabold hover:scale-105 hover:-translate-y-0.5 transition-all ${tag.glass}`}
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
              { id: 'pdf-tools', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-rose-200/90 dark:border-rose-900/50 hover:border-rose-400 hover:shadow-[0_12px_30px_-8px_rgba(244,63,94,0.3)]', accent: 'text-rose-600 dark:text-rose-400', arrowAccent: 'text-rose-500 dark:text-rose-400' },
              { id: 'image-tools', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-cyan-200/90 dark:border-cyan-900/50 hover:border-cyan-400 hover:shadow-[0_12px_30px_-8px_rgba(6,182,212,0.3)]', accent: 'text-cyan-600 dark:text-cyan-400', arrowAccent: 'text-cyan-500 dark:text-cyan-400' },
              { id: 'ai-tools', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-fuchsia-200/90 dark:border-fuchsia-900/50 hover:border-fuchsia-400 hover:shadow-[0_12px_30px_-8px_rgba(217,70,239,0.3)]', accent: 'text-fuchsia-600 dark:text-fuchsia-400', arrowAccent: 'text-fuchsia-500 dark:text-fuchsia-400' },
              { id: 'calculators', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-emerald-200/90 dark:border-emerald-900/50 hover:border-emerald-400 hover:shadow-[0_12px_30px_-8px_rgba(16,185,129,0.3)]', accent: 'text-emerald-600 dark:text-emerald-400', arrowAccent: 'text-emerald-500 dark:text-emerald-400' },
              { id: 'developer-tools', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-indigo-200/90 dark:border-indigo-900/50 hover:border-indigo-400 hover:shadow-[0_12px_30px_-8px_rgba(99,102,241,0.3)]', accent: 'text-indigo-600 dark:text-indigo-400', arrowAccent: 'text-indigo-500 dark:text-indigo-400' },
              { id: 'document-tools', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-amber-200/90 dark:border-amber-900/50 hover:border-amber-400 hover:shadow-[0_12px_30px_-8px_rgba(245,158,11,0.3)]', accent: 'text-amber-600 dark:text-amber-400', arrowAccent: 'text-amber-500 dark:text-amber-400' },
              { id: 'finance-calculators', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-green-200/90 dark:border-green-900/50 hover:border-green-400 hover:shadow-[0_12px_30px_-8px_rgba(34,197,94,0.3)]', accent: 'text-green-600 dark:text-green-400', arrowAccent: 'text-green-500 dark:text-green-400' },
              { id: 'design-studio', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-pink-200/90 dark:border-pink-900/50 hover:border-pink-400 hover:shadow-[0_12px_30px_-8px_rgba(236,72,153,0.3)]', accent: 'text-pink-600 dark:text-pink-400', arrowAccent: 'text-pink-500 dark:text-pink-400' },
              { id: 'annotation-tools', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-purple-200/90 dark:border-purple-900/50 hover:border-purple-400 hover:shadow-[0_12px_30px_-8px_rgba(168,85,247,0.3)]', accent: 'text-purple-600 dark:text-purple-400', arrowAccent: 'text-purple-500 dark:text-purple-400' },
              { id: 'space-astronomy-tools', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-indigo-200/90 dark:border-indigo-900/50 hover:border-indigo-400 hover:shadow-[0_12px_30px_-8px_rgba(99,102,241,0.3)]', accent: 'text-indigo-600 dark:text-indigo-400', arrowAccent: 'text-indigo-500 dark:text-indigo-400' },
              { id: 'earth-simulation-tools', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-teal-200/90 dark:border-teal-900/50 hover:border-teal-400 hover:shadow-[0_12px_30px_-8px_rgba(20,184,166,0.3)]', accent: 'text-teal-600 dark:text-teal-400', arrowAccent: 'text-teal-500 dark:text-teal-400' },
              { id: 'utilities', bg: 'backdrop-blur-md bg-white/80 dark:bg-slate-900/70', border: 'border-blue-200/90 dark:border-blue-900/50 hover:border-blue-400 hover:shadow-[0_12px_30px_-8px_rgba(59,130,246,0.3)]', accent: 'text-blue-600 dark:text-blue-400', arrowAccent: 'text-blue-500 dark:text-blue-400' },
            ] as const).map(({ id, bg, border, accent, arrowAccent }) => {
              const category = coreCategories.find((c) => c.id === id);
              if (!category) return null;
              const toolCount = accessibleTools.filter((t) => t.categoryId === id).length;
              return (
                <Card3DTilt key={id} intensity={7} className="h-full">
                  <Link
                    href={getCategoryLink(id)}
                    className={`card-spotlight relative flex flex-col justify-between p-5 sm:p-6 pb-6 sm:pb-7 rounded-2xl border shadow-xs hover:-translate-y-1.5 transition-all duration-300 group overflow-hidden min-h-[160px] h-full ${bg} ${border}`}
                  >
                    {/* Full-Card Surface Gradient Fill */}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-cyan-500/5 dark:from-indigo-500/15 dark:via-purple-500/10 dark:to-cyan-500/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    {/* Top-Right Soft Radial Ambient Light Spotlight */}
                    <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-100 opacity-30" />

                    <div className="relative z-10 flex flex-col justify-between h-full">
                      <div>
                        {/* Top Header: Icon + Category Badge */}
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300 w-fit shrink-0">
                            <CategoryIcon categoryId={id} size="lg" />
                          </div>
                          <span className="inline-flex items-center rounded-full bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 px-2 py-0.5 text-[9px] font-extrabold text-slate-600 dark:text-slate-350 shrink-0">
                            🔒 100% Local
                          </span>
                        </div>

                        {/* Title & Description */}
                        <h3 className={`text-base font-black leading-snug transition-colors ${accent}`}>
                          {category.name}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-600 dark:text-slate-400 font-medium">
                          {category.description}
                        </p>

                        {/* Top 3 Tool Feature Chips */}
                        {CATEGORY_TOP_TOOLS[id] && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {CATEGORY_TOP_TOOLS[id].map((chip) => (
                              <span
                                key={chip}
                                className="inline-flex items-center rounded-md bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100/80 dark:border-indigo-900/40 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Footer Row: Tool Count + Explore Link */}
                      <div className="mt-5 flex items-center justify-between pt-3.5 border-t border-slate-100/80 dark:border-slate-800/60 shrink-0">
                        <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                          {toolCount} tools
                        </span>
                        <span className={`text-xs font-black flex items-center gap-1 transition-all group-hover:gap-1.5 ${arrowAccent}`}>
                          Explore <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </Card3DTilt>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          3D INTERACTIVE ARCHITECTURE & ECOSYSTEM SHOWCASE
          ═══════════════════════════════════════════════════════ */}
      <section className="px-4 py-16 sm:py-20 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-b from-slate-50/50 via-indigo-50/20 to-white dark:from-slate-950/40 dark:via-indigo-950/20 dark:to-slate-900">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/60 px-3.5 py-1.5 text-xs font-black text-indigo-700 dark:text-indigo-400">
                <Sparkles className="size-3.5 text-indigo-500 animate-pulse" />
                <span>Real-Time 3D Micro-Physics Architecture</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                Engineered for <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent dark:from-blue-400 dark:via-indigo-400 dark:to-cyan-400">Tactile Speed</span> &amp; Zero Latency
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                Experience physical click depressions, GPU-accelerated 3D perspective tilts, and zero-re-render mouse spotlighting powered by WebGL and OKLCH color dynamics.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-4 sm:p-5 pb-5 sm:pb-6 backdrop-blur-md">
                  <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">60+ FPS</p>
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">Hardware Accelerated 3D</p>
                </div>
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-4 sm:p-5 pb-5 sm:pb-6 backdrop-blur-md">
                  <p className="text-2xl font-black text-cyan-600 dark:text-cyan-400">0 ms</p>
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">Client-Side Data Latency</p>
                </div>
              </div>
              <div className="pt-2">
                <Link
                  href={getAbsoluteUrl('/tools')}
                  className="group inline-flex items-center justify-center gap-2 rounded-xl font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white border-2 border-[#1e3a8a] dark:border-[#38bdf8] shadow-[4px_4px_0px_0px_#172554] dark:shadow-[4px_4px_0px_0px_#0369a1,0_0_20px_rgba(6,182,212,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#172554] dark:hover:shadow-[6px_6px_0px_0px_#0369a1,0_0_28px_rgba(6,182,212,0.65)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#172554] dark:active:shadow-[1px_1px_0px_0px_#0369a1] transition-all duration-150 h-11 px-6 text-xs"
                >
                  <span>Launch 3D Tech Stack</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>

            {/* 3D WebGL Canvas Interactive Core Container */}
            <div className="relative rounded-3xl border border-indigo-200/60 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-500/10 via-slate-900/5 to-transparent dark:from-indigo-950/40 dark:via-slate-950/80 dark:to-slate-900 p-2 sm:p-4 shadow-2xl shadow-indigo-500/10 overflow-hidden">
              <Hero3DCanvas />
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-center pointer-events-none">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-500 dark:text-indigo-400 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-full border border-indigo-200/50 dark:border-indigo-800/50 shadow-xs">
                  ✨ Hover &amp; Interact with 3D Core
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <QuickAccessDashboard />

      {/* Daily Curiosity Section */}
      <section className="px-4 py-8 sm:px-6 lg:px-8 bg-slate-50/10 dark:bg-slate-900/5">
        <div className="mx-auto max-w-7xl">
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800/80 bg-gradient-to-br from-indigo-50/40 via-white to-violet-50/30 dark:from-indigo-950/20 dark:via-slate-900 dark:to-violet-950/20 p-6 sm:p-8 pb-7 sm:pb-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-all duration-300">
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
            <div className="group rounded-2xl border-l-4 border-l-red-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 pb-6.5 sm:pb-7.5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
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
              <Link href={getCategoryLink('pdf-tools')} className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-red-700 dark:text-red-400 hover:text-red-800">
                All PDF Tools <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Image Tools */}
            <div className="group rounded-2xl border-l-4 border-l-emerald-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 pb-6.5 sm:pb-7.5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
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
              <Link href={getCategoryLink('image-tools')} className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800">
                All Image Tools <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Calculators */}
            <div className="group rounded-2xl border-l-4 border-l-amber-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 pb-6.5 sm:pb-7.5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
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
              <Link href={getCategoryLink('calculators')} className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-amber-400 hover:text-amber-900">
                All Calculators <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Developer Tools */}
            <div className="group rounded-2xl border-l-4 border-l-cyan-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 pb-6.5 sm:pb-7.5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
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
              <Link href={getCategoryLink('developer-tools')} className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-cyan-700 dark:text-cyan-400 hover:text-cyan-800">
                All Dev Tools <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Annotation Tools */}
            <div className="group rounded-2xl border-l-4 border-l-purple-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 pb-6.5 sm:pb-7.5 shadow-xs flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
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
              <Link href={getCategoryLink('annotation-tools')} className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-purple-700 dark:text-purple-400 hover:text-purple-800">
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
                  className={`group flex gap-4 rounded-2xl border border-l-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 pb-6 sm:pb-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${tone?.border ?? 'border-l-indigo-500'}`}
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
                { gradient: 'from-emerald-500 to-teal-500', shadow: 'shadow-emerald-500/25', border: 'border-emerald-100 dark:border-emerald-900/40 hover:border-emerald-200', iconLabel: '⚡', bg: 'bg-emerald-50/50 dark:bg-emerald-950/10' },
                { gradient: 'from-amber-500 to-orange-500', shadow: 'shadow-amber-500/25', border: 'border-amber-100 dark:border-amber-900/40 hover:border-amber-200', iconLabel: '⚙️', bg: 'bg-amber-50/50 dark:bg-amber-950/10' },
                { gradient: 'from-pink-500 to-rose-500', shadow: 'shadow-pink-500/25', border: 'border-pink-100 dark:border-pink-900/40 hover:border-pink-200', iconLabel: '⬇️', bg: 'bg-pink-50/50 dark:bg-pink-950/10' },
              ][index % 4];
              return (
                <article key={step.title} className={`group relative rounded-2xl border bg-white dark:bg-slate-900 p-6 pb-7.5 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 ${stepConfig.border}`}>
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
            <div className="group relative rounded-2xl border-l-4 border-l-emerald-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 pb-7.5 shadow-xs hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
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
            <div className="group relative rounded-2xl border-l-4 border-l-indigo-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 pb-7.5 shadow-xs hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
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
            <div className="group relative rounded-2xl border-l-4 border-l-amber-500 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 pb-7.5 shadow-xs hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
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
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900/60 px-3 py-1 text-xs font-black text-teal-700 dark:text-teal-400 mb-3 shadow-xs">
              💡 Common Questions
            </span>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              Clear answers about privacy, usage, and platform access.
            </p>
          </div>

          {/* Translucent Glassmorphic FAQ Card Container */}
          <div className="relative overflow-hidden divide-y divide-slate-200/80 dark:divide-slate-800/80 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 shadow-md">
            {/* Top-Right Soft Radial Ambient Light Spotlight */}
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-indigo-500/15 via-purple-500/15 to-cyan-400/15 blur-3xl" />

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
              <details key={q} className="group relative z-10 px-6 py-5.5 cursor-pointer">
                <summary className="list-none flex items-center justify-between gap-4">
                  <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 group-open:text-indigo-600 dark:group-open:text-indigo-400 transition-colors">{q}</span>
                  <span className="shrink-0 ml-auto flex h-7 w-7 items-center justify-center rounded-full bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 group-open:rotate-45 transition-transform duration-200 text-base font-bold">+</span>
                </summary>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-350 leading-relaxed font-medium">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* User Testimonials Section */}
      <TestimonialsSection />

      {/* Final CTA — premium glassmorphic card with multi-stop radial spotlights */}
      <section className="relative overflow-hidden border-t border-slate-200/80 dark:border-slate-800/80 px-4 py-20 sm:px-6 lg:px-8">
        {/* Soft glowing ambient radial spotlights */}
        <div className="pointer-events-none absolute left-1/4 top-0 h-96 w-96 rounded-full bg-indigo-500/15 blur-[100px]" />
        <div className="pointer-events-none absolute right-1/4 bottom-0 h-96 w-96 rounded-full bg-violet-500/15 blur-[100px]" />

        <div className="relative mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center rounded-full bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 border border-indigo-200/80 dark:border-indigo-900/60 px-4 py-1.5 text-xs font-black text-indigo-700 dark:text-indigo-300 mb-6 shadow-2xs">
            🚀 Free. Forever. No account needed.
          </span>
          <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl leading-[1.15]">
            Everything you need.{' '}
            <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500">Browser-only.</span>{' '}Zero compromise.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-350 font-medium">
            ToolVines gives you 300+ professional-grade tools across PDF, image, calculator, developer, and AI categories — all running privately in your browser.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              href={getAbsoluteUrl('/tools')}
              className="tv-btn-primary h-12 px-8 text-sm rounded-xl w-full sm:w-auto"
            >
              Explore All Tools
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={getAbsoluteUrl('/categories')}
              className="tv-btn-secondary h-12 px-8 rounded-xl text-sm w-full sm:w-auto"
            >
              Browse by Category
            </Link>
          </div>
          <p className="mt-6 text-xs font-extrabold text-slate-500 dark:text-slate-400">
            🔒 100% client-side · Zero uploads · No watermarks · Always free
          </p>
        </div>
      </section>
    </main>
  );
}
