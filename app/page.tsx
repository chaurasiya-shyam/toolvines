import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Ban, Lock, MapPin } from 'lucide-react';
import { ToolCard } from '@/components/tool-card';
import { categories, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getCategoryLink, getToolLink } from '@/lib/site-url';
import { QuickAccessDashboard } from '@/components/QuickAccessDashboard';
import { HomepageSearch } from '@/components/HomepageSearch';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { AdSlot } from '@/components/ads/AdSlot';

export const metadata: Metadata = {
  // absolute: the layout template would otherwise append "| ToolVines" a second time.
  title: { absolute: 'ToolVines — Free Online PDF, Image, AI & Developer Tools' },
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
    title: 'ToolVines — Free Online PDF, Image, AI & Developer Tools',
    description:
      'Fast, private, client-side online tools for images, PDFs, developers, and calculations. PDF and image files stay on your device.',
    url: 'https://toolvines.com',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: 'https://toolvines.com/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ToolVines — Free Online Tools Suite',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ToolVines — Free Online PDF, Image, AI & Developer Tools',
    description:
      'Fast, private, client-side online tools for images, PDFs, developers, and calculations. PDF and image files stay on your device.',
    images: ['https://toolvines.com/og-image.png'],
  },
};

/** Shortcuts under the search box: the jobs people come for most. */
const HERO_SHORTCUTS = [
  { label: 'Merge PDF', id: 'pdf-merger' },
  { label: 'Compress PDF', id: 'pdf-compressor' },
  { label: 'Compress image', id: 'image-compressor' },
  { label: 'Resize image', id: 'image-resizer' },
  { label: 'EMI calculator', id: 'emi-calculator' },
  { label: 'GST calculator', id: 'gst-calculator' },
];

const POPULAR_TOOL_IDS = [
  'pdf-merger',
  'pdf-compressor',
  'image-compressor',
  'image-resizer',
  'emi-calculator',
  'gst-calculator',
  'json-formatter',
  'age-calculator',
];

/** Learning and fun pages live outside the toolkit grid (see docs/rebrand/BRAND.md). */
const EXPLORE_CATEGORY_IDS = new Set(['explainers', 'space-astronomy-tools', 'earth-simulation-tools']);

const PROMISES = [
  {
    icon: Lock,
    title: 'Private where it says so',
    text: 'PDF and image tools work inside your browser, so the file stays on your device. Tools that need a server, like AI, say so on the page.',
  },
  {
    icon: Ban,
    title: 'No watermarks, no sign-up',
    text: 'Open a tool and use it. Your downloads come out clean, with nothing added.',
  },
  {
    icon: MapPin,
    title: 'Made for everyday Indian paperwork',
    text: 'GST, EMI, SIP, land units, exam photo sizes and PAN or SSC uploads sit next to the global basics.',
  },
];

const HOME_FAQ = [
  {
    q: 'How does ToolVines guarantee file privacy?',
    a: 'PDF and image tools work inside your browser, so the file never leaves your device. AI tools are different: they send the text you submit to our server to get an answer. Each tool page says how it handles your data.',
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
];

export default function Home() {
  const accessibleTools = tools.filter((tool) => isToolAccessible(tool));
  const toolkitCategories = categories.filter((c) => c.isCore !== false && !EXPLORE_CATEGORY_IDS.has(c.id));
  const toolCountByCategory = new Map<string, number>();
  for (const tool of accessibleTools) {
    toolCountByCategory.set(tool.categoryId, (toolCountByCategory.get(tool.categoryId) ?? 0) + 1);
  }
  const popularTools = POPULAR_TOOL_IDS
    .map((id) => accessibleTools.find((tool) => tool.id === id))
    .filter((tool): tool is (typeof tools)[number] => !!tool);

  const homeFaqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How does ToolVines guarantee file privacy?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'PDF and image tools work inside your browser, so the file never leaves your device. AI tools are different: they send the text you submit to our server to get an answer. Each tool page says how it handles your data.',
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

      {/* Hero: the promise, the search, the jobs people come for */}
      <section className="border-b border-slate-200 bg-white px-4 pb-14 pt-14 dark:border-slate-800 dark:bg-slate-950 sm:px-6 sm:pb-20 sm:pt-20 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">Free online tools · No sign-up</p>
          <h1 className="mt-3 text-[2rem] font-bold leading-[1.12] tracking-[-0.025em] text-slate-900 dark:text-white sm:text-5xl">
            Free online PDF, image and everyday tools
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-400 sm:text-lg">
            Merge and compress PDFs, resize photos, work out EMI and GST, format code. Free PDF, image, AI and
            developer tools that run in your browser.
          </p>
          <div className="mt-8 text-left">
            <HomepageSearch />
          </div>
          <ul className="mt-5 flex flex-wrap justify-center gap-2" aria-label="Popular shortcuts">
            {HERO_SHORTCUTS.map((item) => (
              <li key={item.id}>
                <Link
                  href={getToolLink(item.id)}
                  prefetch={false}
                  className="inline-flex h-9 items-center rounded-full border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:text-indigo-300"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <QuickAccessDashboard />

      {/* Most used */}
      <section className="px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-[28px]">Most used</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">The tools people open first.</p>
            </div>
            <Link
              href="/tools"
              prefetch={false}
              className="hidden items-center gap-1 text-sm font-semibold text-indigo-700 hover:text-indigo-800 dark:text-indigo-300 sm:inline-flex"
            >
              All tools <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {popularTools.map((tool) => (
              <ToolCard
                key={tool.id}
                id={tool.id}
                name={tool.name}
                description={tool.description}
                categoryId={tool.categoryId}
                category={tool.category}
                tags={tool.tags}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Browse by category */}
      <section className="tv-defer border-t border-slate-200 bg-white px-4 py-14 dark:border-slate-800 dark:bg-slate-950 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-[28px]">Browse by category</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Every tool, grouped by the job it does.</p>
          <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {toolkitCategories.map((category) => (
              <li key={category.id}>
                <Link
                  href={getCategoryLink(category.id)}
                  prefetch={false}
                  className="group flex h-full items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                >
                  <CategoryIcon categoryId={category.id} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-heading text-base font-semibold text-slate-900 dark:text-white">{category.name}</span>
                      <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {toolCountByCategory.get(category.id) ?? 0} tools
                      </span>
                    </span>
                    <span className="mt-1 line-clamp-2 block text-sm leading-6 text-slate-600 dark:text-slate-400">
                      {category.description}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="tv-defer px-4 sm:px-6 lg:px-8">
        <AdSlot placement="home-mid" />
      </div>

      {/* Why ToolVines */}
      <section className="tv-defer px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-[28px]">Why ToolVines</h2>
          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-3">
            {PROMISES.map(({ icon: Icon, title, text }) => (
              <div key={title}>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-semibold tracking-[-0.01em] text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="tv-defer border-t border-slate-200 bg-white px-4 py-14 dark:border-slate-800 dark:bg-slate-950 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-[28px]">Frequently asked questions</h2>
          <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {HOME_FAQ.map(({ q, a }) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-slate-900 dark:text-white">
                  {q}
                  <span aria-hidden="true" className="text-xl leading-none text-slate-400 transition-transform duration-150 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing prompt */}
      <section className="tv-defer px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-2xl bg-slate-900 px-6 py-10 text-white dark:bg-slate-900 sm:px-10 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.02em] sm:text-[28px]">Find the right tool in seconds</h2>
            <p className="mt-2 text-sm text-slate-300">{accessibleTools.length} free tools across PDFs, images, money, text and code.</p>
          </div>
          <Link
            href="/tools"
            prefetch={false}
            className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-indigo-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            Browse all tools <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
