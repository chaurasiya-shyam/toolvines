'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { reloadOnceForChunkError } from '@/lib/runtime/chunk-reload'

/**
 * Branded fallback for errors outside a tool's own boundary (navbar, category, blog and static pages).
 * No error message or stack is shown or sent anywhere: it can contain file names or user input.
 */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reloadOnceForChunkError(error)
  }, [error])

  return (
    <main id="main-content" className="min-h-[60vh] py-16 sm:py-20" role="alert">
      <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">Something went wrong</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">This page could not load</h1>
        <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">
          A temporary problem stopped this page. Try again, or open another tool. Files you had not saved may need to be
          chosen again.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-indigo-700 px-5 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            Try again
          </button>
          <Link
            href="/tools"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 hover:border-indigo-300 hover:text-indigo-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            Browse all tools
          </Link>
        </div>
      </div>
    </main>
  )
}
