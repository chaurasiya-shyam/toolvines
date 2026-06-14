import Link from 'next/link';
import type { Metadata } from 'next';
import { categories, getToolsByCategory } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: 'Browse Tool Categories',
  description: 'Explore ToolVines categories for image, PDF, document, AI, calculator, and utility tools.',
  alternates: {
    canonical: '/categories',
  },
  openGraph: {
    title: 'Browse Tool Categories',
    description: 'Explore ToolVines categories for image, PDF, document, AI, calculator, and utility tools.',
    url: '/categories',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Browse ToolVines categories',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Browse Tool Categories',
    description: 'Explore ToolVines categories for image, PDF, document, AI, calculator, and utility tools.',
    images: ['/og-image.png'],
  },
};

export default function CategoriesPage() {
  return (
    <main className="min-h-screen py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-9 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Browse Categories</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Navigate tool families designed for everyday workflows and future expansion.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link key={category.id} href={`/categories/${category.id}`} className="group">
              <article className="group h-full rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:-translate-y-1 hover:border-indigo-200 hover:shadow-[0_18px_40px_-24px_rgba(15,23,42,0.45)]">
                <p className="mb-4 text-4xl">{category.icon}</p>
                <p className="text-lg font-semibold text-slate-900 group-hover:text-indigo-700">
                  {category.name}
                </p>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{category.description}</p>
                <p className="mt-4 text-sm font-semibold text-slate-500">{getToolsByCategory(category.id).length} tools</p>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
