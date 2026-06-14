import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import type { Metadata, Viewport } from 'next'
import { Manrope, Space_Grotesk } from 'next/font/google'
import { NavigationProgressProvider } from '../components/navigation-progress'
import { Navbar } from '../components/navbar'
import { Footer } from '../components/footer'
import './globals.css'

const bodyFont = Manrope({ variable: '--font-body', subsets: ['latin'] })
const displayFont = Space_Grotesk({ variable: '--font-display', subsets: ['latin'] })

export const metadata: Metadata = {
  metadataBase: new URL('https://toolvines.com'),
  title: {
    default: 'ToolVines – Free Browser-Based Tools',
    template: '%s | ToolVines',
  },
  applicationName: 'ToolVines',
  authors: [{ name: 'ToolVines' }],
  creator: 'ToolVines',
  publisher: 'ToolVines',
  description:
    'Free browser-based tools for images, PDFs, documents, calculators, developers, and productivity workflows.',
  keywords: [
    'ToolVines',
    'image tools',
    'PDF tools',
    'online tools',
    'browser tools',
    'productivity tools',
    'utility tools',
    'document tools',
  ],
  alternates: {
    canonical: 'https://toolvines.com',
    languages: {
      'en-US': 'https://toolvines.com',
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
    title: 'ToolVines',
    description:
      'Free browser-based tools for images, PDFs, documents, calculators, and productivity workflows.',
    url: 'https://toolvines.com',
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
    title: 'ToolVines',
    description:
      'Free browser-based tools for images, PDFs, documents, calculators, and productivity workflows.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: ['/favicon.ico', '/icon-192.png', '/icon-512.png', '/icon.svg'],
    shortcut: ['/favicon.ico'],
    apple: '/apple-touch-icon.png',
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
    url: 'https://toolvines.com',
    logo: 'https://toolvines.com/logo.png',
    sameAs: [],
  }

  const webSiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ToolVines',
    url: 'https://toolvines.com',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://toolvines.com/tools?query={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  }

  const webApplicationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'ToolVines',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    url: 'https://toolvines.com',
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
        <NavigationProgressProvider>
          <Navbar />
          {children}
          <Footer />
        </NavigationProgressProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
        {process.env.NODE_ENV === 'production' && <SpeedInsights />}
      </body>
    </html>
  )
}
