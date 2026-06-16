import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact ToolVines for support, product feedback, partnership, or business inquiries.',
  alternates: {
    canonical: 'https://toolvines.com/contact',
  },
  openGraph: {
    title: 'Contact | ToolVines',
    description: 'Contact ToolVines for support, product feedback, partnership, or business inquiries.',
    url: 'https://toolvines.com/contact',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Contact ToolVines',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact | ToolVines',
    description: 'Contact ToolVines for support, product feedback, partnership, or business inquiries.',
    images: ['/og-image.png'],
  },
};

export default function ContactPage() {
  return (
    <main className="min-h-[65vh] bg-linear-to-b from-slate-50 via-white to-cyan-50 py-14">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">Contact</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Get in touch</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            For support, feature requests, bug reports, partnerships, or business inquiries, send an email and we will get back to you.
          </p>

          <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Email</p>
            <a
              href="mailto:toolvines.tv@gmail.com"
              className="mt-1 inline-flex min-h-11 items-center text-base font-semibold text-indigo-700 underline decoration-indigo-300 decoration-2 underline-offset-4 hover:text-indigo-800"
            >
              toolvines.tv@gmail.com
            </a>
          </div>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">About ToolVines Team</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              ToolVines is developed and maintained by the ToolVines Team to deliver reliable, privacy-first productivity tools.
            </p>
            <p className="mt-2 text-sm font-medium text-slate-700">Team: Neelam, Shyam, Vishnu</p>
            <p className="mt-1 text-xs text-slate-500">Support response window: usually within 24 to 48 hours.</p>
          </div>

          <div className="mt-6 text-sm text-slate-600">
            <p>
              Looking for tools first? Visit{' '}
              <Link href="/tools" className="font-semibold text-indigo-700 hover:text-indigo-800">
                all tools
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
