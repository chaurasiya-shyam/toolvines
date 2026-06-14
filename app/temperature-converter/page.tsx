import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import { getSiteUrl } from '@/lib/site-url';

const TOOL_ID = 'temperature-converter';
const TOOL_PATH = '/temperature-converter';
const SITE_URL = getSiteUrl();

const title = 'Temperature Converter - Celsius, Fahrenheit, Kelvin, Rankine, Reaumur';
const description =
  'Convert temperatures instantly between Celsius, Fahrenheit, Kelvin, Rankine, and Reaumur using a fast, free browser-based converter.';
const canonical = `${SITE_URL}${TOOL_PATH}`;

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    'temperature converter',
    'celsius to fahrenheit',
    'fahrenheit to celsius',
    'kelvin converter',
    'rankine converter',
    'reaumur converter',
  ],
  alternates: {
    canonical,
  },
  openGraph: {
    title,
    description,
    url: canonical,
    siteName: 'ToolVines',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ToolVines Temperature Converter',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og-image.png'],
  },
};

export default function TemperatureConverterPage() {
  const tool = getToolById(TOOL_ID);

  if (!tool) {
    notFound();
  }

  return <ToolPageView tool={tool} />;
}
