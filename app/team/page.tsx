import type { Metadata } from 'next';
import { Cpu, Code2, Network } from 'lucide-react';
import { Linkedin } from '@/components/social-icons';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Meet the Team',
  description: 'Learn about the leadership, engineers, and founders behind ToolVines and NeelStack Solutions Private Limited.',
  alternates: {
    canonical: '/team',
  },
  openGraph: {
    title: 'Meet the ToolVines Team | Leadership & Engineering',
    description: 'Get details on our team members, software architecture setups, and platform mission.',
    url: '/team',
    siteName: 'ToolVines',
    type: 'website',
  },
};

export default function TeamPage() {
  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/team/#organization`,
        'name': 'NeelStack Solutions Private Limited',
        'url': 'https://neelstack.com',
        'logo': `${SITE_URL}/logo.png`,
      },
      {
        '@type': 'Person',
        'name': 'Neelam Chaurasiya',
        'jobTitle': 'Co-Founder',
        'worksFor': {
          '@type': 'Organization',
          'name': 'NeelStack Solutions Private Limited'
        },
        'sameAs': 'https://www.linkedin.com/in/neelam-chaurasiya-b39881418'
      },
      {
        '@type': 'Person',
        'name': 'Shyam Chaurasiya',
        'jobTitle': 'Founder & Engineering Lead',
        'worksFor': {
          '@type': 'Organization',
          'name': 'NeelStack Solutions Private Limited'
        },
        'sameAs': 'https://www.linkedin.com/in/shyamssc'
      },
      {
        '@type': 'Person',
        'name': 'Vishnu Chaurasiya',
        'jobTitle': 'Senior Developer',
        'worksFor': {
          '@type': 'Organization',
          'name': 'NeelStack Solutions Private Limited'
        },
        'sameAs': 'https://www.linkedin.com/in/vishnu-chaurasiya-1210-'
      },
      {
        '@type': 'BreadcrumbList',
        'itemListElement': [
          {
            '@type': 'ListItem',
            'position': 1,
            'name': 'Home',
            'item': SITE_URL
          },
          {
            '@type': 'ListItem',
            'position': 2,
            'name': 'Team',
            'item': `${SITE_URL}/team`
          }
        ]
      }
    ]
  };

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }} />

      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">

        {/* Intro */}
        <section className="text-center max-w-3xl mx-auto space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Our People</p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight sm:text-5xl">Meet the Team</h1>
          <p className="text-base text-slate-500 leading-relaxed">
            The core team at NeelStack Solutions Private Limited managing, designing, and operating ToolVines to provide browser-local productivity utilities for users worldwide.
          </p>
        </section>

        {/* Detailed Team profiles */}
        <section className="space-y-8">

          {/* Neelam */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs group hover:border-indigo-200 transition-colors">
            <div className="space-y-3 text-left">
              <div>
                <h2 className="text-xl font-black text-slate-900">Neelam Chaurasiya</h2>
                <p className="text-sm text-indigo-650 font-bold mt-0.5">Co-Founder</p>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                Focused on operations, business strategy and company growth.
              </p>
              <div className="pt-2">
                <a
                  href="https://www.linkedin.com/in/neelam-chaurasiya-b39881418"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 transition"
                >
                  <Linkedin className="h-4 w-4 text-indigo-600" /> Connect on LinkedIn
                </a>
              </div>
            </div>
          </div>

          {/* Shyam */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs group hover:border-indigo-200 transition-colors">
            <div className="space-y-3 text-left">
              <div>
                <h2 className="text-xl font-black text-slate-900">Shyam Chaurasiya</h2>
                <p className="text-sm text-indigo-650 font-bold mt-0.5">Founder & Engineering Lead</p>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                Responsible for product architecture, software engineering and technology strategy.
              </p>
              <div className="pt-2">
                <a
                  href="https://www.linkedin.com/in/shyamssc"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 transition"
                >
                  <Linkedin className="h-4 w-4 text-indigo-600" /> Connect on LinkedIn
                </a>
              </div>
            </div>
          </div>

          {/* Vishnu */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs group hover:border-indigo-200 transition-colors">
            <div className="space-y-3 text-left">
              <div>
                <h2 className="text-xl font-black text-slate-900">Vishnu Chaurasiya</h2>
                <p className="text-sm text-indigo-650 font-bold mt-0.5">Senior Developer</p>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                Responsible for high-performance frontend interfaces, backend features, and system reliability.
              </p>
              <div className="pt-2">
                <a
                  href="https://www.linkedin.com/in/vishnu-chaurasiya-1210-"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 transition"
                >
                  <Linkedin className="h-4 w-4 text-indigo-600" /> Connect on LinkedIn
                </a>
              </div>
            </div>
          </div>

        </section>

        {/* Technical Architecture overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">Our Technical Philosophy</h2>
            <p className="text-xs text-slate-500 mt-0.5">How Shyam and Vishnu design ToolVines for efficiency and safety.</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3 text-xs leading-relaxed text-slate-600">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-indigo-600 font-bold">
                <Code2 className="h-4.5 w-4.5" />
                <span>Client-Side Compilation</span>
              </div>
              <p>Whenever you compress an image or convert text cases, processing executes inside your browser using JavaScript and HTML5 canvas APIs, bypassing server pipelines to keep file data private.</p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-indigo-600 font-bold">
                <Network className="h-4.5 w-4.5" />
                <span>Edge Web Architecture</span>
              </div>
              <p>We leverage next-generation Next.js server frameworks optimized via global CDNs, delivering sub-second tool loading, lightweight footprints, and full responsiveness on mobile screens.</p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-indigo-600 font-bold">
                <Cpu className="h-4.5 w-4.5" />
                <span>AI Integrations</span>
              </div>
              <p>Platform intelligence aggregates metadata and keyword indexes using semantic algorithms, rendering suggestions and workflows customized to your browser local context.</p>
            </div>
          </div>
        </section>

      </div>
    </main>
  );
}
