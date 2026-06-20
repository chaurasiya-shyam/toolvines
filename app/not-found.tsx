import Link from 'next/link'
import type { Metadata } from 'next'
import { buildNotFoundMetadata } from '@/lib/seo/metadata'
import { getAbsoluteUrl, getCategoryLink } from '@/lib/site-url'

export const metadata: Metadata = buildNotFoundMetadata(
  'Page Not Found',
  'The page you requested is unavailable. Explore ToolVines tools and categories.',
)

export default function NotFoundPage() {
  return (
    <main className="min-h-screen py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">404</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Page not found</h1>
        <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
          The URL may be outdated or unavailable. Continue with the most used ToolVines sections below.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link
            href={getAbsoluteUrl('/tools')}
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
          >
            Browse All Tools
          </Link>
          <Link
            href={getAbsoluteUrl('/categories')}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-200 hover:text-indigo-700"
          >
            Browse Categories
          </Link>
          <Link
            href={getCategoryLink('developer-tools')}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-200 hover:text-indigo-700"
          >
            Developer Tools
          </Link>
          <Link
            href={getAbsoluteUrl('/')}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-200 hover:text-indigo-700"
          >
            Go Home
          </Link>
        </div>
      </div>
    </main>
  )
}
