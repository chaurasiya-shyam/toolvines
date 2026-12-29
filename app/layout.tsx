import { VercelAnalyticsWrapper } from '@/components/analytics/VercelAnalyticsWrapper'
import { Suspense } from 'react'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { HideOnEmbed } from '@/components/ui/HideOnEmbed'
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics'
import { Clarity } from '@/components/analytics/Clarity'
import { FeedbackLauncher } from '@/components/feedback/FeedbackLauncher'
import { getSiteUrl, isProductionIndexableSite } from '@/lib/site-url'
import { WebMcpProvider } from '@/components/WebMcpProvider'
import { ConsentGate } from '@/components/analytics/ConsentGate'
import { CONSENT_KEY } from '@/lib/consent'
import { CookieConsent } from '@/components/ui/CookieConsent'
import { SkipToMainLink } from '@/components/ui/SkipToMainLink'
import { AdSenseScript } from '@/components/ads/AdSenseScript'
import { FirstPartyAnalytics } from '@/components/analytics/FirstPartyAnalytics'
import { SensitiveWorkspaceGate } from '@/components/analytics/SensitiveWorkspaceGate'
import { TelemetryMonitor } from '@/components/monitoring/TelemetryMonitor'
import { ChunkErrorRecovery } from '@/components/monitoring/ChunkErrorRecovery'
import { getAdSenseClientId, isValidAdSenseClientId } from '@/lib/ads/config'

import { NavigationProgressProvider } from '../components/navigation-progress'
import { Navbar } from '../components/navbar'
import { Footer } from '../components/footer'
import { ToastProvider } from '@/components/ui/ToastProvider'
import { CurrencyProvider } from '@/lib/contexts/CurrencyContext'
import { BrandThemeProvider } from '@/lib/contexts/BrandThemeContext'
import ShortcutListener from '@/components/tools/shared/ShortcutListener'
import { MouseSpotlight } from '@/components/effects/mouse-spotlight'
import { tools } from '@/lib/catalog'
import { isToolAccessible } from '@/lib/catalog/availability'
import './globals.css'

// Inter and Plus Jakarta Sans, both under the SIL Open Font License. Only the Latin file is kept: with
// next/font/google, one rupee sign on a page downloaded another 108 KB. Other signs use the device's font.
const sansFont = localFont({ src: '../public/fonts/inter-latin.woff2', variable: '--font-inter', weight: '100 900', display: 'swap' })
const jakartaFont = localFont({ src: '../public/fonts/plus-jakarta-sans-latin.woff2', variable: '--font-jakarta', weight: '200 800', display: 'swap' })

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? ''
const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID ?? ''
const ADSENSE_CLIENT_ID = getAdSenseClientId()
const HAS_ADSENSE_CLIENT = isValidAdSenseClientId(ADSENSE_CLIENT_ID)
const GOOGLE_SITE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? ''
const BING_VERIFICATION = process.env.NEXT_PUBLIC_BING_VERIFICATION ?? '739ffa9e9af344ebb8bd675accc45aa4'
const YANDEX_VERIFICATION = process.env.NEXT_PUBLIC_YANDEX_VERIFICATION ?? 'a139f203933f77e6'
// getSiteUrl() always returns https://toolvines.com in production
// thanks to the normalizeApex() normalization in site-url-base.ts
const SITE_URL = getSiteUrl()
const WWW_SITE_URL = SITE_URL.includes('localhost') ? SITE_URL : 'https://toolvines.com'
const IS_PRIMARY_SITE = SITE_URL === 'https://toolvines.com'
const IS_INDEXABLE_SITE = isProductionIndexableSite()
const IS_VERCEL_PRODUCTION = process.env.VERCEL_ENV === 'production'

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

const accessibleTools = tools.filter((tool) => isToolAccessible(tool));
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
    url: WWW_SITE_URL,
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: `${WWW_SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'ToolVines — Free Online Tools for PDFs, Images, Calculators & More',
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
    icon: [
      { url: '/icon.svg', media: '(prefers-color-scheme: light)', type: 'image/svg+xml' },
      { url: '/icon-light.svg', media: '(prefers-color-scheme: dark)', type: 'image/svg+xml' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  },
  manifest: '/manifest.webmanifest',
  verification: {
    google: GOOGLE_SITE_VERIFICATION || undefined,
    yandex: YANDEX_VERIFICATION || undefined,
    other: {
      'launchzone-verification': '04ade8ffad9a3b1203c8c32dacfcdeba',
      ...(BING_VERIFICATION ? { 'msvalidate.01': BING_VERIFICATION } : {}),
    },
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F8F6' },
    { media: '(prefers-color-scheme: dark)', color: '#0A120F' },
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
    '@id': `${WWW_SITE_URL}/#organization`,
    name: 'ToolVines',
    legalName: 'NeelStack Solutions Private Limited',
    alternateName: ['ToolVines', 'Tool Vines', 'toolvines', 'toolvines.com'],
    url: WWW_SITE_URL,
    description: 'ToolVines is a comprehensive suite of free, fast, client-side online tools for PDF processing, image editing, developer utilities, and daily productivity.',
    logo: {
      '@type': 'ImageObject',
      url: `${WWW_SITE_URL}/logo.png`,
    },
    brand: {
      '@type': 'Brand',
      name: 'ToolVines',
      url: WWW_SITE_URL,
    },
    parentOrganization: {
      '@type': 'Organization',
      name: 'NeelStack Solutions Private Limited',
      url: 'https://neelstack.com',
    },
    knowsAbout: [
      'PDF Conversion & Manipulation',
      'Image Compression & Resizing',
      'Web Developer Utilities',
      'Calculators & Financial Tools',
      'Browser-based AI Productivity Tools',
      'Client-Side Data Privacy',
    ],
    sameAs: [
      'https://www.linkedin.com/company/neelstack',
      'https://www.facebook.com/toolvines',
      'https://www.instagram.com/_neelstack',
      'https://www.youtube.com/@neelstack',
      'https://x.com/neelstack'
    ],
  }

  const webSiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${WWW_SITE_URL}/#website`,
    name: 'ToolVines',
    alternateName: ['ToolVines', 'Tool Vines', 'toolvines', 'toolvines.com'],
    url: WWW_SITE_URL,
    inLanguage: 'en-US',
    description: 'Free online tools for PDFs, images, developers, AI writing and calculators. PDF and image tools keep files on your device.',
    publisher: {
      '@id': `${WWW_SITE_URL}/#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${WWW_SITE_URL}/tools?query={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }

  const webApplicationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${WWW_SITE_URL}/#webapp`,
    name: 'ToolVines',
    alternateName: ['ToolVines App', 'ToolVines Online Tools'],
    description: `Free online browser-based utilities suite with ${roundedToolCount}+ tools for image compression, PDF management, code formatting, and calculation workflows.`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    url: WWW_SITE_URL,
    browserRequirements: 'Requires JavaScript. Requires HTML5.',
    featureList: [
      'PDF tools that run in the browser',
      'Fast Image Compression and Conversion',
      'Developer Formatters and Decoders',
      'Financial and Mathematical Calculators',
      'File tools that do not upload your files',
    ],
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  }

  return (
    <html lang="en" className={`${sansFont.variable} ${jakartaFont.variable} bg-background`} suppressHydrationWarning>
      <head>
        {IS_INDEXABLE_SITE && HAS_ADSENSE_CLIENT ? (
          <meta name="google-adsense-account" content={ADSENSE_CLIENT_ID} />
        ) : null}
        <link rel="alternate" type="text/markdown" href="/llms.txt" />
        <link rel="ai-catalog" type="application/ai-catalog+json" href="/.well-known/ai-catalog.json" />
        <script
          type="speculationrules"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              prefetch: [
                {
                  // Only a page someone is about to open. Fetching pages up front delayed the current one.
                  source: 'document',
                  where: {
                    and: [
                      { href_matches: '/*' },
                      { not: { href_matches: '/api/*' } },
                      { not: { href_matches: '/admin*' } },
                    ],
                  },
                  eagerness: 'moderate',
                },
              ],
            }),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Hindi pages share this layout, so correct the page language before anything is drawn.
              if (/^\\/hi(\\/|$)/.test(location.pathname)) document.documentElement.lang = 'hi';
              try {
                function tv_applyTheme() {
                  const saved = localStorage.getItem('theme') || localStorage.getItem('tv_theme');
                  const isDark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                }
                tv_applyTheme();
                // The cookie question is part of the page. Hide it before it is drawn if it was answered already.
                if (localStorage.getItem('${CONSENT_KEY}')) document.documentElement.dataset.consent = 'saved';
                const mq = window.matchMedia('(prefers-color-scheme: dark)');
                if (mq.addEventListener) {
                  mq.addEventListener('change', tv_applyTheme);
                } else {
                  mq.onchange = tv_applyTheme;
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webApplicationJsonLd) }} />
        <BrandThemeProvider>
          <ToastProvider>
            <CurrencyProvider>
              <HideOnEmbed>
                <SkipToMainLink />
              </HideOnEmbed>
              <ShortcutListener />
              <ChunkErrorRecovery />
              <MouseSpotlight />
              <NavigationProgressProvider>
                <HideOnEmbed>
                  <Navbar />
                </HideOnEmbed>
                <div id="main-content" tabIndex={-1} className="outline-none">
                  <SensitiveWorkspaceGate>{children}</SensitiveWorkspaceGate>
                </div>
                <HideOnEmbed>
                  <Footer />
                  <FeedbackLauncher />
                  <CookieConsent />
                </HideOnEmbed>
              </NavigationProgressProvider>
            </CurrencyProvider>
          </ToastProvider>
        </BrandThemeProvider>

        {/* WebMCP: registers ToolVines tools with browser AI agent API (Chrome 149+) */}
        <WebMcpProvider />
        <TelemetryMonitor />
        <Suspense fallback={null}>
          <FirstPartyAnalytics />
        </Suspense>

        {IS_INDEXABLE_SITE && GA_MEASUREMENT_ID ? (
          <Suspense fallback={null}>
            <ConsentGate>
              <GoogleAnalytics measurementId={GA_MEASUREMENT_ID} />
            </ConsentGate>
          </Suspense>
        ) : null}
        {IS_INDEXABLE_SITE && CLARITY_PROJECT_ID ? (
          <Suspense fallback={null}>
            <ConsentGate>
              <Clarity projectId={CLARITY_PROJECT_ID} />
            </ConsentGate>
          </Suspense>
        ) : null}
        {IS_INDEXABLE_SITE && HAS_ADSENSE_CLIENT ? (
          <Suspense fallback={null}>
            <AdSenseScript indexable={IS_INDEXABLE_SITE} />
          </Suspense>
        ) : null}
        {IS_VERCEL_PRODUCTION && <VercelAnalyticsWrapper />}
      </body>
    </html>
  )
}
