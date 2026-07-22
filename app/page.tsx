import Link from 'next/link';
import {
  ArrowRight,
  Bolt,
  CalendarCheck2,
  Headset,
  Search,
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

const featureIconMap = {
  zap: Zap,
  shield: ShieldCheck,
  gem: Sparkles,
  smartphone: Smartphone,
  sparkles: Sparkles,
  support: Headset,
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
      <section className="relative overflow-hidden px-4 pb-18 pt-14 sm:px-6 sm:pt-18 lg:px-8 lg:pb-22">
        <div className="pointer-events-none absolute -left-20 top-14 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-20 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-4 right-1/3 h-56 w-56 rounded-full bg-teal-400/20 blur-3xl" />

        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <div className="mb-5 flex flex-wrap gap-2 animate-fade-in select-none">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-400">
                🚀 {roundedToolCount}+ Tools
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-100 dark:border-cyan-900/50 px-3 py-1 text-xs font-bold text-cyan-700 dark:text-cyan-400">
                🔒 100% Browser-Based
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/50 px-3 py-1 text-xs font-bold text-teal-700 dark:text-teal-400">
                🛡️ Privacy First
              </span>
            </div>
            <h1 className="max-w-2xl text-2xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-3xl lg:text-4xl tracking-tight">
              Free Online Tools for PDFs, Images, Documents, Calculators &amp; Developers
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-350 sm:text-lg">
              Powerful online tools for images, PDFs, documents, developers, and daily productivity. Fast, private, and browser-first.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={getAbsoluteUrl('/tools')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                Explore Tools
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={getAbsoluteUrl('/categories')}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-6 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300 transition-colors hover:border-indigo-300 hover:text-indigo-700"
              >
                Browse Categories
              </Link>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">{roundedToolCount}+</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Ready tools</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">{coreCategories.length}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Core categories</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">100%</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Browser-based</p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-[0_24px_45px_-30px_rgba(15,23,42,0.45)] sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Find a tool quickly</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">No sign-up required</p>
            </div>
            <HomepageSearch />
            <div className="mt-5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">Trending Searches:</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { name: 'Age Calculator', id: 'age-calculator' },
                  { name: 'PDF Merger', id: 'pdf-merger' },
                  { name: 'Image Compressor', id: 'image-compressor' },
                  { name: 'Case Converter', id: 'case-converter' },
                  { name: 'Base64 Decoder', id: 'base64-decoder' },
                  { name: 'JSON Formatter', id: 'json-formatter' },
                  { name: 'Word Counter', id: 'word-counter-pro' },
                  { name: 'QR Code Generator', id: 'qr-code-generator' },
                  { name: 'PDF Splitter', id: 'pdf-splitter' },
                  { name: 'GPA Calculator', id: 'gpa-calculator' },
                  { name: 'Image Resizer', id: 'image-resizer' },
                  { name: 'JWT Decoder', id: 'jwt-decoder' },
                ].map((tag) => (
                  <Link
                    key={tag.name}
                    href={getToolLink(tag.id)}
                    className="inline-flex items-center rounded-lg bg-slate-50 dark:bg-slate-950 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-800 hover:border-indigo-200 px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition"
                  >
                    🔍 {tag.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid Section */}
      <section className="px-4 py-12 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Online Productivity Tool Categories
            </h2>
            <p className="mt-1 text-slate-500 dark:text-slate-400 text-sm">Explore specialized workflows grouped by utility category.</p>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {coreCategories.map((category) => (
              <Link
                key={category.id}
                href={getCategoryLink(category.id)}
                className="flex flex-col justify-between p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-850 hover:shadow-md transition duration-300 group min-h-32 shadow-xs"
              >
                <div>
                  <span className="text-3xl block group-hover:scale-110 transition duration-300 w-fit" aria-hidden>
                    {category.icon}
                  </span>
                  <h3 className="mt-3.5 text-sm font-black text-slate-800 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition">
                    {category.name}
                  </h3>
                </div>
                <span className="mt-4 text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 group-hover:text-indigo-800 dark:group-hover:text-indigo-350">
                  View Tools <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <QuickAccessDashboard />

      {/* Daily Curiosity Section */}
      <section className="px-4 py-8 sm:px-6 lg:px-8 bg-slate-50/30 dark:bg-slate-900/5">
        <div className="mx-auto max-w-7xl">
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  {dailyCuriosity.badge}
                </span>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" /> Daily Curiosity
                </span>
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white leading-tight">
                {dailyCuriosity.question}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-4xl flex items-start gap-1.5">
                <span className="text-lg leading-none shrink-0" aria-hidden="true">{dailyCuriosity.icon}</span>
                <span>{dailyCuriosity.fact}</span>
              </p>
            </div>
            <Link
              href={getToolLink(dailyCuriosity.toolId)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-black text-white hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-600/10 self-stretch md:self-auto cursor-pointer shrink-0"
            >
              {dailyCuriosity.ctaText}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Category Tools Directory Quick Links (SEO Keyword Rich Section) */}
      <section className="px-4 py-16 sm:px-6 lg:px-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight sm:text-4xl">
              Core Utility Directories &amp; Features
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
              Quickly jump to our most popular secure online tools. Everything runs locally in your browser.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 pt-4">
            {/* PDF Tools */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-2xl" aria-hidden>Document Tools</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">PDF &amp; Doc Tools</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Modify and merge documents locally in seconds.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-350 space-y-2 pt-1">
                  <li>
                    <Link href={getAbsoluteUrl('/tools/pdf-compressor')} className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      ⚡ Compress PDF
                    </Link>
                  </li>
                  <li>
                    <Link href={getAbsoluteUrl('/tools/pdf-merger')} className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      🔗 Merge PDF
                    </Link>
                  </li>
                  <li>
                    <Link href={getAbsoluteUrl('/tools/pdf-splitter')} className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      ✂️ Split PDF
                    </Link>
                  </li>
                </ul>
              </div>
              <Link
                href={getCategoryLink('pdf-tools')}
                className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                All PDF Tools
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Image Tools */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-2xl" aria-hidden>Media Design</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Image Tools</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Resize, crop, and convert images inside your browser sandbox.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-350 space-y-2 pt-1">
                  <li>
                    <Link href={getAbsoluteUrl('/tools/universal-image-converter')} className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      🔄 JPG to PNG / WebP
                    </Link>
                  </li>
                  <li>
                    <Link href={getAbsoluteUrl('/tools/image-resizer')} className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      📐 Image Resizer
                    </Link>
                  </li>
                  <li>
                    <Link href={getAbsoluteUrl('/tools/image-cropper')} className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      ✂️ Crop Image
                    </Link>
                  </li>
                </ul>
              </div>
              <Link
                href={getCategoryLink('image-tools')}
                className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                All Image Tools
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Annotation Tools */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-2xl" aria-hidden>🎨</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Annotation Tools</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Draw, label, and export ML datasets with interactive annotation canvas.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-350 space-y-2 pt-1">
                  <li>
                    <Link href={getAbsoluteUrl('/tools/annotation-viewer')} className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      🎯 Universal Annotation Tool
                    </Link>
                  </li>
                  <li>
                    <span className="text-slate-600 dark:text-slate-400">📦 COCO Dataset Builder</span>
                  </li>
                  <li>
                    <span className="text-slate-600 dark:text-slate-400">🏷️ YOLO & LabelMe Export</span>
                  </li>
                </ul>
              </div>
              <Link
                href={getCategoryLink('annotation-tools')}
                className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                All Annotation Tools
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Calculators */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-2xl" aria-hidden>Calculators</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Core Calculators</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Calculate interest rates, age milestones, and unit scales instantly.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-350 space-y-2 pt-1">
                  <li>
                    <Link href={getAbsoluteUrl('/tools/age-calculator')} className="hover:text-indigo-650 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      🎂 Age Calculator
                    </Link>
                  </li>
                  <li>
                    <Link href={getAbsoluteUrl('/tools/emi-calculator')} className="hover:text-indigo-650 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      💳 EMI Calculator
                    </Link>
                  </li>
                  <li>
                    <Link href={getAbsoluteUrl('/tools/gst-calculator')} className="hover:text-indigo-650 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      📈 GST Calculator
                    </Link>
                  </li>
                </ul>
              </div>
              <Link
                href={getCategoryLink('calculators')}
                className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                All Calculators
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Developer Tools */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <span className="text-2xl" aria-hidden>Developer Tools</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Developer Tools</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Format logs, decode tokens, and audit configurations.</p>
                <ul className="text-xs font-semibold text-slate-600 dark:text-slate-350 space-y-2 pt-1">
                  <li>
                    <Link href={getAbsoluteUrl('/tools/json-formatter')} className="hover:text-indigo-650 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      📦 JSON Formatter
                    </Link>
                  </li>
                  <li>
                    <Link href={getAbsoluteUrl('/tools/base64-decoder')} className="hover:text-indigo-650 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      🔑 Base64 Encoder / Decoder
                    </Link>
                  </li>
                  <li>
                    <Link href={getAbsoluteUrl('/tools/uuid-generator')} className="hover:text-indigo-650 dark:hover:text-indigo-400 flex items-center gap-1 transition">
                      🆔 UUID Generator
                    </Link>
                  </li>
                </ul>
              </div>
              <Link
                href={getCategoryLink('developer-tools')}
                className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                All Developer Tools
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                <Bolt className="mr-2 inline h-6 w-6 text-cyan-600 dark:text-cyan-400" />
                Popular Online Productivity Tools
              </h2>
              <p className="mt-2 text-slate-600 dark:text-slate-350">Reliable favorites used for everyday productivity tasks.</p>
            </div>
            <Link href={getAbsoluteUrl('/tools')} className="text-sm font-semibold text-indigo-600 dark:text-indigo-405 transition-colors hover:text-indigo-700 dark:hover:text-indigo-300">
              View all tools
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popularTools.map((tool) => (
              <ToolCard key={tool.id} {...tool} />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-slate-950 px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              <Sparkles className="mr-2 inline h-6 w-6 text-teal-600 dark:text-teal-400" />
              Why Teams Choose ToolVines
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-600 dark:text-slate-350">
              Built for practical workflows with clear controls, responsive layouts, and trust-focused product decisions.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {homeFeatures.map((feature) => {
              const Icon = featureIconMap[feature.icon];

              return (
                <article key={feature.title} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm transition-shadow hover:shadow-md">
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${feature.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{feature.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              <CalendarCheck2 className="mr-2 inline h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              How ToolVines Works
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-350">A direct workflow with no extra click before the tool interface.</p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {homeSteps.map((step, index) => (
              <article key={step.title} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
                  {index + 1}
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How Browser-Local Processing Works */}
      <section className="bg-slate-50 dark:bg-slate-900/10 border-t border-slate-200 dark:border-slate-800 px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-2">
              🔒 On-Device Privacy
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              How Browser-Local Processing Works
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-600 dark:text-slate-350">
              ToolVines is engineered to keep your files secure. Every transaction runs entirely inside your browser sandbox.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 mb-4">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">1. No Upload Pipelines</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  When you select a PDF or image, it is read into your browser&apos;s local memory. The file is never transmitted to our servers or hosted in external storage.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 mb-4">
                  <Bolt className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">2. Client-Side Computation</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Calculations, file format conversions, and rendering are executed via client-side JavaScript and HTML5 canvas layers executing in your local thread.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 mb-4">
                  <Zap className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">3. Direct Sandboxed Saving</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  The outputs are converted into local data buffers and downloaded directly to your machine. No file logs, records, or cached buffers exist on our backend.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PDF Tools Comparison Block */}
      <section className="bg-white dark:bg-slate-950 border-y border-slate-200 dark:border-slate-800 px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-100 dark:border-cyan-900/50 px-3 py-1 text-xs font-bold text-cyan-700 dark:text-cyan-400 mb-2">
              📊 Core Utilities
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              PDF Tool Comparison
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-600 dark:text-slate-350">
              Quickly compare features of our most-used browser-based PDF utilities.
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
      <section className="px-4 py-16 sm:px-6 lg:px-8 bg-slate-50/50 dark:bg-slate-900/10">
        <div className="mx-auto max-w-4xl">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/50 px-3 py-1 text-xs font-bold text-teal-700 dark:text-teal-400 mb-2">
              💡 FAQs
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-350">
              Clear answers regarding privacy, usage rules, and platform access.
            </p>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">How does ToolVines guarantee file privacy?</h3>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                We design our tools around client-side browser execution. When you compress an image or edit a PDF, all processing executes directly in your local browser sandbox. No file data is sent to our servers.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Will these tools add watermarks to my files?</h3>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                No. ToolVines does not add branding, logos, or watermarks to your outputs. All exported files (PDFs, images, data files) are saved completely clean.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Do I need to pay or create an account?</h3>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                No sign-up, registration, or credit card is required. All core utilities are immediately available to use for free without any usage limits.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Which file formats are supported?</h3>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                ToolVines supports high-utility formats across category sets, including PDF, JPG, PNG, WEBP, JSON, CSV, and YOLO/LabelMe dataset formats.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl text-center">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">Built for Consistent, Trustworthy Productivity</h2>
          <p className="mx-auto mt-4 max-w-4xl text-base leading-7 text-slate-600 dark:text-slate-350 sm:text-lg">
            ToolVines helps students, professionals, and teams complete document and media tasks faster in the browser. Every tool page explains what it does, what formats it supports, and what you can download.
          </p>
          <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-300 sm:text-base">
            Clear interfaces, realistic messaging, and privacy-first defaults.
          </p>
        </div>
      </section>
    </main>
  );
}
