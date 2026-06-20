'use client'

import Script from 'next/script'
import { useEffect, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

declare global {
  interface Window {
    dataLayer: Record<string, unknown>[]
    gtag?: (...args: any[]) => void
  }
}

type GoogleAnalyticsProps = {
  measurementId: string
}

export function GoogleAnalytics({ measurementId }: GoogleAnalyticsProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [consent, setConsent] = useState<boolean | null>(null)

  useEffect(() => {
    const checkConsent = () => {
      if (typeof window !== 'undefined') {
        const val = localStorage.getItem('tv_cookie_consent')
        setConsent(val === 'accepted')
      }
    }
    checkConsent()
    window.addEventListener('cookie-consent-changed', checkConsent)
    return () => window.removeEventListener('cookie-consent-changed', checkConsent)
  }, [])

  useEffect(() => {
    if (!consent || !measurementId || typeof window === 'undefined' || typeof window.gtag !== 'function') {
      return
    }

    const query = searchParams?.toString()
    const pagePath = query ? `${pathname}?${query}` : pathname

    window.gtag('config', measurementId, {
      page_path: pagePath,
      page_location: window.location.href,
      page_title: document.title,
    })
  }, [consent, measurementId, pathname, searchParams])

  if (consent !== true || !measurementId) {
    return null
  }

  return (
    <>
      <Script
        id="ga4-src"
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${measurementId}', { send_page_view: false });
        `}
      </Script>
    </>
  )
}
