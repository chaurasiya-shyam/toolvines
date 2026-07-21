import Link from 'next/link';
import type { Metadata } from 'next';
import { categories, tools } from '@/lib/catalog';
import { dedicatedIntentRoutes, getPopularIntentRoutes } from '@/lib/seo-routes';

export const metadata: Metadata = {
  title: 'Route Directory',
  description: 'Directory of popular tool URLs and intent pages for quick access.',
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: '/routes',
  },
  openGraph: {
    title: 'Route Directory',
    description: 'Directory of popular tool URLs and intent pages for quick access.',
    url: '/routes',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/api/og?title=Route%20Directory',
        width: 1200,
        height: 630,
        alt: 'ToolVines route directory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Route Directory',
    description: 'Directory of popular tool URLs and intent pages for quick access.',
    images: ['/api/og?title=Route%20Directory'],
  },
};

export default function RoutesPage() {
  const intentRoutes = getPopularIntentRoutes();

  return (
    <main className="min-h-screen py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Route Directory</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">
            Direct links to major tool pages, categories, and high-intent URLs like image-to-20kb or image-to-100kb.
          </p>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">Popular Intent URLs</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {intentRoutes.map((route) => (
              <li key={route}>
                <Link href={route} className="block rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
                  {route}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">Dedicated Landing URLs</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dedicatedIntentRoutes.map((route) => (
              <li key={route}>
                <Link href={route} className="block rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
                  {route}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">Tool URLs</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => {
              if (tool.available === false) {
                return (
                  <li key={tool.id}>
                    <div className="flex cursor-not-allowed items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-500">
                      <span>/tools/{tool.id}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Coming Soon</span>
                    </div>
                  </li>
                );
              }

              return (
                <li key={tool.id}>
                  <Link href={`/tools/${tool.id}`} className="block rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
                    /tools/{tool.id}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">Category URLs</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <li key={category.id}>
                <Link href={`/categories/${category.id}`} className="block rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700">
                  /categories/{category.id}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
