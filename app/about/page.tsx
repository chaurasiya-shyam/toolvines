import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'About',
  description: 'Learn about ToolVines, our mission, team, and how we build reliable privacy-first online tools.',
  alternates: {
    canonical: `${SITE_URL}/about`,
  },
  openGraph: {
    title: 'About | ToolVines',
    description: 'Meet the ToolVines team and learn how we build practical, privacy-first tools for everyday workflows.',
    url: `${SITE_URL}/about`,
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'About ToolVines',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About | ToolVines',
    description: 'Meet the ToolVines team and learn how we build practical, privacy-first tools for everyday workflows.',
    images: ['/og-image.png'],
  },
};

const teamMembers = ['Neelam Chaurasiya', 'Shyam', 'Vishnu Chaurasiya'] as const;

export default function AboutPage() {
  return (
    <main className="min-h-[70vh] bg-linear-to-b from-slate-50 via-white to-cyan-50 py-14">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="border-b border-slate-200 pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">About</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">About ToolVines</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              ToolVines builds practical online tools for images, PDFs, documents, developers, calculators, and everyday productivity workflows.
            </p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700">
            <section>
              <h2 className="text-lg font-semibold text-slate-900">Our Mission</h2>
              <p className="mt-2">
                We focus on utility-first product design: clear interfaces, fast workflows, and reliable output quality that help people finish tasks quickly.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">How We Build</h2>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                <li>Privacy-first approach with browser-focused processing when possible.</li>
                <li>Practical defaults with controls for power users.</li>
                <li>Continuous validation for routes, metadata, and tool integrity.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">Team & Ownership</h2>
              <p className="mt-2">
                ToolVines is developed and maintained by the ToolVines Team.
              </p>
              <p className="mt-2 font-medium text-slate-800">Key contributors: {teamMembers.join(', ')}</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">Contact</h2>
              <p className="mt-2">For support, partnerships, or business inquiries:</p>
              <a
                href="mailto:toolvines.tv@gmail.com"
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-indigo-700 underline decoration-indigo-300 decoration-2 underline-offset-4 hover:text-indigo-800"
              >
                toolvines.tv@gmail.com
              </a>
              <p className="mt-2 text-xs text-slate-500">Typical response time: within 24 to 48 hours.</p>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
