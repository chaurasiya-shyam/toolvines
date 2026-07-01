import { VercelAnalyticsWrapper } from '@/components/analytics/VercelAnalyticsWrapper'
import { Suspense } from 'react'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { HideOnEmbed } from '@/components/ui/HideOnEmbed'
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics'
import { Clarity } from '@/components/analytics/Clarity'
import { FeedbackWidget } from '@/components/feedback/FeedbackWidget'
import { BrandThemeSwitcherWidget } from '@/components/theme/BrandThemeSwitcherWidget'
import { getSiteUrl } from '@/lib/site-url'
import { WebMcpProvider } from '@/components/WebMcpProvider'
import { TelemetryMonitor } from '@/components/monitoring/TelemetryMonitor'

import { NavigationProgressProvider } from '../components/navigation-progress'
import { Navbar } from '../components/navbar'
import { Footer } from '../components/footer'
import { ToastProvider } from '@/components/ui/ToastProvider'
import { CurrencyProvider } from '@/lib/contexts/CurrencyContext'
import { BrandThemeProvider } from '@/lib/contexts/BrandThemeContext'
import ShortcutListener from '@/components/tools/shared/ShortcutListener'
import { tools } from '@/lib/catalog'
import { isToolAccessible } from '@/lib/catalog/availability'
import './globals.css'

const sansFont = Inter({ variable: '--font-sans', subsets: ['latin'] })

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? ''
const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID ?? ''
const GOOGLE_SITE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? ''
const BING_VERIFICATION = process.env.NEXT_PUBLIC_BING_VERIFICATION ?? ''
const YANDEX_VERIFICATION = process.env.NEXT_PUBLIC_YANDEX_VERIFICATION ?? 'a139f203933f77e6'
const SITE_URL = getSiteUrl()
const IS_PRIMARY_SITE = SITE_URL === 'https://toolvines.com'
const IS_INDEXABLE_SITE = process.env.VERCEL_ENV === 'production' && IS_PRIMARY_SITE

function getMetadataBaseUrl(siteUrl: string) {
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV) {
    return new URL('https://toolvines.com')
  }
  try {
    return new URL(siteUrl)
  } catch {
    return new URL('https://toolvines.com')
  }
}

const accessibleTools = tools.filter((tool) => isToolAccessible(tool) && tool.categoryId !== 'ai-tools');
const roundedToolCount = Math.floor(accessibleTools.length / 10) * 10;

export const metadata: Metadata = {
  metadataBase: getMetadataBaseUrl(SITE_URL),
  title: {
    default: 'ToolVines - Powerful Online Tools for Everyday Work',
    template: '%s | ToolVines',
  },
  applicationName: 'ToolVines',
  authors: [{ name: 'ToolVines' }],
  creator: 'ToolVines',
  publisher: 'ToolVines',
  description:
    `Use ${roundedToolCount}+ free online tools for PDFs, images, documents, calculators, and developer workflows. Fast, secure, privacy-focused tools that work directly in your browser.`,
  keywords: [
    'ToolVines',
    'free online tools',
    'image tools online',
    'PDF tools free',
    'online calculators',
    'browser utilities',
    'productivity tools',
    'web developer tools',
    'document conversion',
    'image compressor',
    'image resizer',
    'pdf merger',
    'pdf splitter',
    'gpa calculator',
    'age calculator',
    'salary calculator',
    'base64 decoder',
    'json formatter',
    'case converter',
    'qr code generator',
    'privacy-first tools',
    'client-side web tools',
  ],
  alternates: {
    canonical: '/',
    languages: {
      'en-US': '/',
    },
  },
  robots: {
    index: IS_INDEXABLE_SITE,
    follow: IS_INDEXABLE_SITE,
    googleBot: {
      index: IS_INDEXABLE_SITE,
      follow: IS_INDEXABLE_SITE,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: 'ToolVines - Powerful Online Tools for Everyday Work',
    description:
      `Use ${roundedToolCount}+ free online tools for PDFs, images, documents, calculators, and developer workflows. Fast, secure, privacy-focused tools that work directly in your browser.`,
    url: SITE_URL,
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ToolVines',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ToolVines - Powerful Online Tools for Everyday Work',
    description:
      `Use ${roundedToolCount}+ free online tools for PDFs, images, documents, calculators, and developer workflows. Fast, secure, privacy-focused tools that work directly in your browser.`,
    images: ['/og-image.png'],
  },
  icons: {
    icon: ['/favicon.ico', '/icon-192.png', '/icon-512.png', '/icon.svg'],
    shortcut: ['/favicon.ico'],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/manifest.webmanifest',
  verification: {
    google: GOOGLE_SITE_VERIFICATION || undefined,
    yandex: YANDEX_VERIFICATION || undefined,
    other: BING_VERIFICATION
      ? {
        'msvalidate.01': BING_VERIFICATION,
      }
      : undefined,
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8FAFC' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'ToolVines',
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    sameAs: [
      'https://www.linkedin.com/company/toolvines',
      'https://www.facebook.com/toolvines',
      'https://www.instagram.com/toolvines',
      'https://www.youtube.com/@toolvinesofficial',
      'https://x.com/toolvines'
    ],
  }

  const webSiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ToolVines',
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/tools?query={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }

  const webApplicationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'ToolVines',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    url: SITE_URL,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  }

  return (
    <html lang="en" className={`${sansFont.variable} bg-background`}>
      {/* Preconnect for Google Fonts used in PDF signature tool — prevents CLS from late font loads */}
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Lora:ital,wght@0,400;0,600;1,400&family=Fira+Code:wght@400;500&family=Noto+Sans+Devanagari:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webApplicationJsonLd) }} />
        <BrandThemeProvider>
          <ToastProvider>
            <CurrencyProvider>
              <HideOnEmbed>
                <a
                  href="#main-content"
                  className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-99999 focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg focus:outline-none"
                >
                  Skip to Main Content
                </a>
              </HideOnEmbed>
              <ShortcutListener />
              <NavigationProgressProvider>
                <HideOnEmbed>
                  <Navbar />
                </HideOnEmbed>
                <main id="main-content" tabIndex={-1} className="outline-none">
                  {children}
                </main>
                <HideOnEmbed>
                  <Footer />
                  <FeedbackWidget />
                  <BrandThemeSwitcherWidget />
                </HideOnEmbed>
              </NavigationProgressProvider>
            </CurrencyProvider>
          </ToastProvider>
        </BrandThemeProvider>

        {/* WebMCP: registers ToolVines tools with browser AI agent API (Chrome 149+) */}
        <WebMcpProvider />
        <TelemetryMonitor />

        {IS_INDEXABLE_SITE && GA_MEASUREMENT_ID ? (
          <Suspense fallback={null}>
            <GoogleAnalytics measurementId={GA_MEASUREMENT_ID} />
          </Suspense>
        ) : null}
        {IS_INDEXABLE_SITE && CLARITY_PROJECT_ID ? (
          <Suspense fallback={null}>
            <Clarity projectId={CLARITY_PROJECT_ID} />
          </Suspense>
        ) : null}
        {IS_INDEXABLE_SITE && <VercelAnalyticsWrapper />}
      </body>
    </html>
  )
}
