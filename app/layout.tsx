import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import type { Metadata, Viewport } from 'next'
import { Manrope, Space_Grotesk } from 'next/font/google'
import { Navbar } from '../components/navbar'
import { Footer } from '../components/footer'
import { getSiteUrl } from '@/lib/site-url'
import './globals.css'

const bodyFont = Manrope({ variable: '--font-body', subsets: ['latin'] })
const displayFont = Space_Grotesk({ variable: '--font-display', subsets: ['latin'] })
const siteUrl = getSiteUrl()

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Free Browser-Based Tools',
    template: '%s | ToolVines',
  },
  applicationName: 'ToolVines',
  description:
    'Create, convert, and simplify tasks with browser-based tools for images, PDFs, documents, AI productivity, calculators, and utilities.',
  keywords:
    'ToolVines, free online tools, image tools, pdf tools, document tools, ai tools, calculators, utilities',
  alternates: {
    canonical: '/',
    languages: {
      'en-US': '/',
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: 'Free Browser-Based Tools',
    description:
      'Create, convert, and simplify tasks with browser-based tools for images, PDFs, documents, AI productivity, calculators, and utilities.',
    url: '/',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'ToolVines - Free Browser-Based Tools',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Browser-Based Tools',
    description:
      'Create, convert, and simplify tasks with browser-based tools for images, PDFs, documents, AI productivity, calculators, and utilities.',
    images: ['/twitter-image'],
  },
  icons: {
    icon: [
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    shortcut: ['/icon.svg'],
    apple: '/icon.svg',
  },
  manifest: '/manifest.webmanifest',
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
    url: siteUrl,
    logo: `${siteUrl}/icon.svg`,
    sameAs: [],
  }

  const webSiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ToolVines',
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/tools?query={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }

  const webApplicationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'ToolVines',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    url: siteUrl,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  }

  return (
    <html lang="en" className={`${bodyFont.variable} ${displayFont.variable} bg-background`}>
      <body className="font-sans antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webApplicationJsonLd) }} />
        <Navbar />
        {children}
        <Footer />
        {process.env.NODE_ENV === 'production' && <Analytics />}
        {process.env.NODE_ENV === 'production' && <SpeedInsights />}
      </body>
    </html>
  )
}
