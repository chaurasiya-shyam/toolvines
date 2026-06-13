import Link from 'next/link';
import type { Metadata } from 'next';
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
import { categories, homeFeatures, homeSteps, tools } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: 'Free Browser-Based Tools',
  description:
    'Create, convert, and simplify tasks with browser-based tools for images, PDFs, documents, AI productivity, calculators, and utilities.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Free Browser-Based Tools',
    description:
      'Create, convert, and simplify tasks with browser-based tools for images, PDFs, documents, AI productivity, calculators, and utilities.',
    url: '/',
    type: 'website',
  },
  twitter: {
    title: 'Free Browser-Based Tools',
    description:
      'Create, convert, and simplify tasks with browser-based tools for images, PDFs, documents, AI productivity, calculators, and utilities.',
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

export default function Home() {
  const popularTools = [...tools]
    .sort((a, b) => {
      if ((b.featured ? 1 : 0) !== (a.featured ? 1 : 0)) {
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
      }

      return b.reviews - a.reviews;
    })
    .slice(0, 8);

  return (
    <main className="min-h-screen">
      <section className="relative overflow-hidden px-4 pb-18 pt-14 sm:px-6 sm:pt-18 lg:px-8 lg:pb-22">
        <div className="pointer-events-none absolute -left-20 top-14 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-20 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-4 right-1/3 h-56 w-56 rounded-full bg-teal-400/20 blur-3xl" />

        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-indigo-700">
              ToolVines
            </p>
            <h1 className="max-w-2xl text-4xl font-bold leading-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Create, Convert, Simplify
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              Free online tools for images, PDFs, documents, and productivity. Fast, secure, and browser-based.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/tools"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                Explore Tools
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/categories"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-700"
              >
                Browse Categories
              </Link>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div>
                <p className="text-xl font-bold text-slate-900">12+</p>
                <p className="text-xs text-slate-500">Ready tools</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900">6</p>
                <p className="text-xs text-slate-500">Core categories</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900">100%</p>
                <p className="text-xs text-slate-500">Browser-based</p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_24px_45px_-30px_rgba(15,23,42,0.45)] sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">Find a tool quickly</p>
              <p className="text-xs text-slate-500">No sign-up required</p>
            </div>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search: image resizer, pdf merger, age calculator..."
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {categories.slice(0, 6).map((category) => (
                <Link
                  key={category.id}
                  href={`/categories/${category.id}`}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-all hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <span className="mr-2" aria-hidden>
                    {category.icon}
                  </span>
                  {category.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                <Bolt className="mr-2 inline h-6 w-6 text-cyan-600" />
                Popular Tools
              </h2>
              <p className="mt-2 text-slate-600">Reliable favorites used for everyday productivity tasks.</p>
            </div>
            <Link href="/tools" className="text-sm font-semibold text-indigo-600 transition-colors hover:text-indigo-700">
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

      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              <Sparkles className="mr-2 inline h-6 w-6 text-teal-600" />
              Why teams choose ToolVines
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-600">
              Built for practical workflows with clear controls, responsive layouts, and trust-focused product decisions.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {homeFeatures.map((feature) => {
              const Icon = featureIconMap[feature.icon];

              return (
                <article key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
                  <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${feature.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{feature.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              <CalendarCheck2 className="mr-2 inline h-6 w-6 text-indigo-600" />
              How ToolVines works
            </h2>
            <p className="mt-3 text-slate-600">A direct workflow with no extra click before the tool interface.</p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {homeSteps.map((step, index) => (
              <article key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
                  {index + 1}
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl text-center">
          <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Built for consistent, trustworthy workflows</h2>
          <p className="mx-auto mt-4 max-w-4xl text-base leading-7 text-slate-600 sm:text-lg">
            ToolVines helps students, professionals, and teams complete document and media tasks faster in the browser. Every tool page explains what it does, what formats it supports, and what you can download.
          </p>
          <p className="mt-4 text-sm font-semibold text-slate-700 sm:text-base">
            Clear interfaces, realistic messaging, and privacy-first defaults.
          </p>
        </div>
      </section>
    </main>
  );
}
