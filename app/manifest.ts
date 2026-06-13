import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ToolVines',
    short_name: 'ToolVines',
    description: 'Free browser-based tools for images, PDFs, documents, AI, calculators, and utilities.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#F8FAFC',
    icons: [
      {
        src: '/icon.svg',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  }
}
