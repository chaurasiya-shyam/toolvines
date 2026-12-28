'use client'

import { useEffect } from 'react'
import { reloadOnceForChunkError } from '@/lib/runtime/chunk-reload'

/**
 * Last-resort fallback when the root layout itself fails. It replaces the whole document, so it
 * renders its own <html> and uses inline styles (global CSS may not have loaded).
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reloadOnceForChunkError(error)
  }, [error])

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif', background: '#f8fafc', color: '#0f172a' }}>
        <main role="alert" style={{ maxWidth: 560, margin: '0 auto', padding: '96px 24px', textAlign: 'center' }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#4338ca', textTransform: 'uppercase', letterSpacing: '0.05em' }}>ToolVines</p>
          <h1 style={{ fontSize: 28, margin: '8px 0 16px' }}>ToolVines could not load</h1>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: '#475569' }}>
            A temporary problem stopped the page. Please try again in a moment.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 32, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={reset}
              style={{ height: 44, padding: '0 20px', borderRadius: 12, border: 0, background: '#4338ca', color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
            >
              Try again
            </button>
            {/* A full page load, not client navigation: client navigation may be what failed. */}
            <button
              type="button"
              onClick={() => {
                window.location.href = window.location.origin
              }}
              style={{ height: 44, padding: '0 20px', borderRadius: 12, border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
            >
              Go to home page
            </button>
          </div>
        </main>
      </body>
    </html>
  )
}
