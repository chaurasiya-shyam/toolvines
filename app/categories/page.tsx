import Link from 'next/link';
import type { Metadata } from 'next';
import { categories, getToolsByCategory } from '@/lib/catalog';
import { buildListingMetadata } from '@/lib/seo/metadata';
import { getCategoryLink } from '@/lib/site-url';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { Card3DTilt } from '@/components/effects/Card3DTilt';
import { AINetworkBg } from '@/components/ui/ai-network-bg';

export const metadata: Metadata = buildListingMetadata({
  title: 'Browse Free Online Tool Categories | ToolVines',
  description: 'Explore ToolVines categories for image, PDF, document, AI, calculator, developer, and utility tools.',
  canonicalPath: '/categories',
  ogAlt: 'Browse ToolVines categories',
});

const CATEGORY_GLOW_MAP: Record<string, string> = {
  'pdf-tools': 'cat-glow-pdf',
  'image-tools': 'cat-glow-image',
  'ai-tools': 'cat-glow-ai',
  calculators: 'cat-glow-calc',
  'developer-tools': 'cat-glow-dev',
  'document-tools': 'cat-glow-doc',
  'design-studio': 'cat-glow-design',
  'finance-calculators': 'cat-glow-finance',
  'land-measurement-tools': 'cat-glow-land',
  'marketing-tools': 'cat-glow-marketing',
  'social-media-tools': 'cat-glow-social',
  'space-astronomy-tools': 'cat-glow-space',
  'earth-simulation-tools': 'cat-glow-earth',
  utilities: 'cat-glow-utils',
  explainers: 'cat-glow-explain',
  'annotation-tools': 'cat-glow-annot',
  'video-tools': 'cat-glow-video',
};

const CATEGORY_TOKEN_MAP: Record<string, string> = {
  'pdf-tools': 'pdf',
  'image-tools': 'image',
  'ai-tools': 'ai',
  calculators: 'calc',
  'developer-tools': 'dev',
  'document-tools': 'doc',
  'design-studio': 'design',
  'finance-calculators': 'finance',
  'land-measurement-tools': 'land',
  'marketing-tools': 'marketing',
  'social-media-tools': 'social',
  'space-astronomy-tools': 'space',
  'earth-simulation-tools': 'earth',
  utilities: 'utils',
  explainers: 'explain',
  'annotation-tools': 'annot',
  'video-tools': 'video',
};

export default function CategoriesPage() {
  const coreCategories = categories.filter((c) => c.isCore !== false);
  const explainerCategories = categories.filter((c) => c.isCore === false);

  return (
    <main className="min-h-screen py-10 sm:py-12 space-y-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 pb-8 sm:pb-9 shadow-md">
          {/* 3D Celestial Shockwave Engine */}
          <AINetworkBg />

          {/* Full Surface Ambient Gradient Fill */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-cyan-500/5 dark:from-indigo-500/15 dark:via-purple-500/10 dark:to-cyan-500/15" />
          
          {/* Top-Right Soft Radial Ambient Light Spotlight */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

          <div className="relative z-10">
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl tracking-tight">Browse Tool Categories</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-350 sm:text-base font-medium">
              Navigate core utility tool families designed for fast, browser-first daily workflows with zero uploads.
            </p>
          </div>
        </div>

        {/* Core Categories Section */}
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            🚀 Core Utility Tool Categories
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {coreCategories.map((category) => {
              const glowClass = CATEGORY_GLOW_MAP[category.id] ?? 'cat-glow-default';
              const catToken = CATEGORY_TOKEN_MAP[category.id] ?? 'default';

              return (
                <Card3DTilt key={category.id} intensity={7} className="h-full">
                  <Link href={getCategoryLink(category.id)} className="block h-full group">
                    <article className={`card-spotlight group relative h-full flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-6 pb-7.5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${glowClass}`}>
                      {/* Full-Card Surface Ambient Gradient Fill */}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/8 via-purple-500/5 to-cyan-500/8 dark:from-indigo-500/15 dark:via-purple-500/10 dark:to-cyan-500/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      
                      {/* Top-Right Soft Radial Ambient Light Spotlight */}
                      <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-2xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-100 opacity-30" />

                      <div
                        className="absolute inset-x-0 top-0 h-[3px] rounded-t-2xl opacity-0 transition-opacity duration-200 group-hover:opacity-100 z-10"
                        style={{ background: `var(--cat-${catToken})` }}
                      />
                      <div>
                        <div className="relative z-10 mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 w-fit">
                          <CategoryIcon categoryId={category.id} size="lg" />
                        </div>
                        <p className="relative z-10 text-lg font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {category.name}
                        </p>
                        <p className="relative z-10 mt-2 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-400 font-medium">{category.description}</p>
                      </div>

                      <div className="relative z-10 mt-5 flex items-center justify-between pt-3.5 border-t border-slate-100 dark:border-slate-800/60">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {getToolsByCategory(category.id).length} tools
                        </span>
                        <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform inline-flex items-center gap-0.5">
                          Explore &rarr;
                        </span>
                      </div>
                    </article>
                  </Link>
                </Card3DTilt>
              );
            })}
          </div>
        </div>

        {/* Explainer / Fun Facts Section */}
        {explainerCategories.length > 0 && (
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="mb-6">
              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-900/50">
                Educational &amp; Interactive
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-2">
                💡 Fun Facts, Explainers &amp; Simulations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Visual guides detailing how technology, networks, geography, and financial systems work behind the scenes.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {explainerCategories.map((category) => (
                <Card3DTilt key={category.id} intensity={6} className="h-full">
                  <Link href={getCategoryLink(category.id)} className="block h-full group">
                    <article className="card-spotlight group h-full flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/70 p-5 sm:p-6 pb-6.5 transition-all hover:border-amber-400 dark:hover:border-amber-600 hover:shadow-md">
                      <div className="flex items-start gap-4">
                        <div className="shrink-0 transition-transform duration-300 group-hover:scale-110">
                          <CategoryIcon categoryId={category.id} size="md" />
                        </div>
                        <div>
                          <p className="text-base font-bold text-slate-900 dark:text-white group-hover:text-amber-600 transition">
                            {category.name}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600 dark:text-slate-400">{category.description}</p>
                          <p className="mt-2 text-xs font-bold text-amber-600 dark:text-amber-400">{getToolsByCategory(category.id).length} explainers</p>
                        </div>
                      </div>
                    </article>
                  </Link>
                </Card3DTilt>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
