import type { Metadata } from 'next';
import { Cpu, Code2, Network, ShieldAlert } from 'lucide-react';
import { Linkedin } from '@/components/social-icons';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Meet the Team',
  description: 'Learn about the leadership, engineers, and software architects behind ToolVines and our technical mission.',
  alternates: {
    canonical: `${SITE_URL}/team`,
  },
  openGraph: {
    title: 'Meet the ToolVines Team | Leadership & Engineering',
    description: 'Get details on our team members, software architecture setups, and platform mission.',
    url: `${SITE_URL}/team`,
    siteName: 'ToolVines',
    type: 'website',
  },
};

import { TeamAvatar } from '@/components/TeamAvatar';

const AvatarNeelam = () => (
  <TeamAvatar src="/team/neelam.jpg" alt="Neelam Chaurasiya" avatarType="neelam" sizeClass="h-28 w-28" />
);

const AvatarShyam = () => (
  <TeamAvatar src="/team/shyam.jpg" alt="Shyam Chaurasiya" avatarType="shyam" sizeClass="h-28 w-28" />
);

const AvatarVishnu = () => (
  <TeamAvatar src="/team/vishnu.jpg" alt="Vishnu Chaurasiya" avatarType="vishnu" sizeClass="h-28 w-28" />
);

export default function TeamPage() {
  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/team/#organization`,
        'name': 'ToolVines',
        'url': SITE_URL,
        'logo': `${SITE_URL}/logo.png`,
      },
      {
        '@type': 'Person',
        'name': 'Neelam Chaurasiya',
        'jobTitle': 'Co-Founder & Director',
        'worksFor': {
          '@type': 'Organization',
          'name': 'ToolVines'
        },
        'sameAs': 'https://www.linkedin.com/in/neelam-chaurasiya-b39881418'
      },
      {
        '@type': 'Person',
        'name': 'Shyam Chaurasiya',
        'jobTitle': 'Lead Software Architect',
        'worksFor': {
          '@type': 'Organization',
          'name': 'ToolVines'
        },
        'sameAs': 'https://www.linkedin.com/in/shyamssc'
      },
      {
        '@type': 'Person',
        'name': 'Vishnu Chaurasiya',
        'jobTitle': 'Software Engineer',
        'worksFor': {
          '@type': 'Organization',
          'name': 'ToolVines'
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
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-650">Our People</p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight sm:text-5xl">Meet the Team</h1>
          <p className="text-base text-slate-550 leading-relaxed">
            The core team managing, designing, and operating ToolVines to provide browser-local productivity utilities for millions of users worldwide.
          </p>
        </section>

        {/* Detailed Team profiles */}
        <section className="space-y-8">
          
          {/* Neelam */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs flex flex-col md:flex-row gap-6 items-center md:items-start group hover:border-indigo-200 transition-colors">
            <div className="shrink-0">
              <AvatarNeelam />
            </div>
            <div className="flex-1 space-y-3 text-center md:text-left">
              <div>
                <h2 className="text-xl font-black text-slate-900">Neelam Chaurasiya</h2>
                <p className="text-sm text-indigo-650 font-bold mt-0.5">Co-Founder & Director</p>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                Neelam oversees business operations, strategic planning, partnerships, and growth initiatives at ToolVines. She works closely with the product and engineering teams to help deliver practical digital solutions that simplify everyday workflows.
              </p>
              <div className="pt-2">
                <a
                  href="https://www.linkedin.com/in/neelam-chaurasiya-b39881418"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-650 hover:text-indigo-600 transition"
                >
                  <Linkedin className="h-4 w-4 text-indigo-600" /> Connect on LinkedIn
                </a>
              </div>
            </div>
          </div>

          {/* Shyam */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs flex flex-col md:flex-row gap-6 items-center md:items-start group hover:border-indigo-200 transition-colors">
            <div className="shrink-0">
              <AvatarShyam />
            </div>
            <div className="flex-1 space-y-3 text-center md:text-left">
              <div>
                <h2 className="text-xl font-black text-slate-900">Shyam Chaurasiya</h2>
                <p className="text-sm text-indigo-650 font-bold mt-0.5">Lead Software Architect</p>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                Shyam leads platform architecture, software engineering, AI integration, infrastructure, and product development. He is responsible for designing and building the core technology behind ToolVines.
              </p>
              <div className="pt-2">
                <a
                  href="https://www.linkedin.com/in/shyamssc"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-650 hover:text-indigo-600 transition"
                >
                  <Linkedin className="h-4 w-4 text-indigo-600" /> Connect on LinkedIn
                </a>
              </div>
            </div>
          </div>

          {/* Vishnu */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs flex flex-col md:flex-row gap-6 items-center md:items-start group hover:border-indigo-200 transition-colors">
            <div className="shrink-0">
              <AvatarVishnu />
            </div>
            <div className="flex-1 space-y-3 text-center md:text-left">
              <div>
                <h2 className="text-xl font-black text-slate-900">Vishnu Chaurasiya</h2>
                <p className="text-sm text-indigo-650 font-bold mt-0.5">Software Engineer</p>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
                Vishnu contributes to frontend and backend development, testing, feature implementation, and platform maintenance across the ToolVines ecosystem.
              </p>
              <div className="pt-2">
                <a
                  href="https://www.linkedin.com/in/vishnu-chaurasiya-1210-"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-650 hover:text-indigo-600 transition"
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
