import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, Zap, Sparkles, HeartHandshake } from 'lucide-react';
import { Linkedin, Facebook, Instagram, Youtube, Twitter } from '@/components/social-icons';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'About ToolVines',
  description: 'Meet the ToolVines team and discover how we build secure, browser-first tools for images, PDFs, developer workflows, and calculations.',
  alternates: {
    canonical: `${SITE_URL}/about`,
  },
  openGraph: {
    title: 'About ToolVines | Productivity Tools Platform',
    description: 'Learn about our mission, co-founder, and technology stack powering privacy-first online tools.',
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
    title: 'About ToolVines | Productivity Tools Platform',
    description: 'Learn about our mission, co-founder, and technology stack powering privacy-first online tools.',
    images: ['/og-image.png'],
  },
};

import { TeamAvatar } from '@/components/TeamAvatar';

const AvatarNeelam = () => (
  <TeamAvatar src="/team/neelam.jpg" alt="Neelam Chaurasiya" avatarType="neelam" sizeClass="h-24 w-24" />
);

const AvatarShyam = () => (
  <TeamAvatar src="/team/shyam.jpg" alt="Shyam Chaurasiya" avatarType="shyam" sizeClass="h-24 w-24" />
);

const AvatarVishnu = () => (
  <TeamAvatar src="/team/vishnu.jpg" alt="Vishnu Chaurasiya" avatarType="vishnu" sizeClass="h-24 w-24" />
);

export default function AboutPage() {
  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/about/#organization`,
        'name': 'ToolVines',
        'url': SITE_URL,
        'logo': `${SITE_URL}/logo.png`,
        'description': 'ToolVines is a platform offering AI-powered tools, PDF utilities, image processing tools, calculators, converters, and productivity solutions.',
        'sameAs': [
          'https://www.linkedin.com/company/toolvines',
          'https://www.facebook.com/toolvines',
          'https://www.instagram.com/toolvines',
          'https://www.youtube.com/@toolvinesofficial',
          'https://x.com/toolvines'
        ]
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
            'name': 'About Us',
            'item': `${SITE_URL}/about`
          }
        ]
      }
    ]
  };

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }} />

      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Core Company Identity */}
        <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs sm:p-10 space-y-6">
          <div className="border-b border-slate-100 pb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-650">Company Profile</p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">About ToolVines</h1>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-600">
              ToolVines is a platform offering AI-powered tools, PDF utilities, image processing tools, calculators, converters, and productivity solutions designed to help users complete everyday digital tasks quickly and efficiently.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col justify-between">
              <ShieldCheck className="h-6 w-6 text-indigo-600 mb-2" />
              <div>
                <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">Privacy First</h3>
                <p className="text-xs text-slate-500 mt-1">Browser-focused client-side execution leaves files locally secure on your machine.</p>
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col justify-between">
              <Zap className="h-6 w-6 text-cyan-600 mb-2" />
              <div>
                <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">High Velocity</h3>
                <p className="text-xs text-slate-500 mt-1">Direct-action templates bypass signup barriers, getting work done immediately.</p>
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col justify-between">
              <Sparkles className="h-6 w-6 text-emerald-600 mb-2" />
              <div>
                <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">Precision Audits</h3>
                <p className="text-xs text-slate-500 mt-1">Formulas and ratios are calibrated continuously against official data sources.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Meet the Team Section */}
        <section className="space-y-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-905 tracking-tight">Meet the Team</h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-1.5">
              The engineers, designers, and operators driving simplicity and performance for digital task workflows globally.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Neelam */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between text-center relative group hover:border-indigo-300 transition-colors">
              <div className="space-y-4">
                <AvatarNeelam />
                <div>
                  <h3 className="text-base font-black text-slate-850">Neelam Chaurasiya</h3>
                  <p className="text-xs text-indigo-650 font-bold mt-0.5">Co-Founder & Director</p>
                </div>
                <p className="text-xs leading-relaxed text-slate-550 text-justify">
                  Neelam oversees business operations, strategic planning, partnerships, and growth initiatives at ToolVines. She works closely with the product and engineering teams to help deliver practical digital solutions that simplify everyday workflows.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100">
                <a
                  href="https://www.linkedin.com/in/neelam-chaurasiya-b39881418"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 transition"
                >
                  <Linkedin className="h-4 w-4 text-indigo-600" />
                  Connect on LinkedIn
                </a>
              </div>
            </div>

            {/* Shyam */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between text-center relative group hover:border-indigo-300 transition-colors">
              <div className="space-y-4">
                <AvatarShyam />
                <div>
                  <h3 className="text-base font-black text-slate-850">Shyam Chaurasiya</h3>
                  <p className="text-xs text-indigo-650 font-bold mt-0.5">Lead Software Architect</p>
                </div>
                <p className="text-xs leading-relaxed text-slate-550 text-justify">
                  Shyam leads platform architecture, software engineering, AI integration, infrastructure, and product development. He is responsible for designing and building the core technology behind ToolVines.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100">
                <a
                  href="https://www.linkedin.com/in/shyamssc"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 transition"
                >
                  <Linkedin className="h-4 w-4 text-indigo-600" />
                  Connect on LinkedIn
                </a>
              </div>
            </div>

            {/* Vishnu */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between text-center relative group hover:border-indigo-300 transition-colors">
              <div className="space-y-4">
                <AvatarVishnu />
                <div>
                  <h3 className="text-base font-black text-slate-850">Vishnu Chaurasiya</h3>
                  <p className="text-xs text-indigo-650 font-bold mt-0.5">Software Engineer</p>
                </div>
                <p className="text-xs leading-relaxed text-slate-550 text-justify">
                  Vishnu contributes to frontend and backend development, testing, feature implementation, and platform maintenance across the ToolVines ecosystem.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100">
                <a
                  href="https://www.linkedin.com/in/vishnu-chaurasiya-1210-"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 transition"
                >
                  <Linkedin className="h-4 w-4 text-indigo-600" />
                  Connect on LinkedIn
                </a>
              </div>
            </div>
          </div>

          <div className="text-center pt-2">
            <Link
              href="/team"
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-650 hover:text-indigo-800 transition"
            >
              Learn more about our team and technology →
            </Link>
          </div>
        </section>

        {/* Connect With Us / Social Channels */}
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">Connect With Us</h2>
            <p className="text-xs text-slate-500 mt-0.5">Follow our channels for product announcements, server changelogs, and tool tips.</p>
          </div>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { name: 'LinkedIn', icon: Linkedin, color: 'text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100', url: 'https://www.linkedin.com/company/toolvines' },
              { name: 'Facebook', icon: Facebook, color: 'text-blue-800 bg-blue-50/50 border-blue-200 hover:bg-blue-100/50', url: 'https://www.facebook.com/toolvines' },
              { name: 'Instagram', icon: Instagram, color: 'text-pink-700 bg-pink-50 border-pink-200 hover:bg-pink-100', url: 'https://www.instagram.com/toolvines' },
              { name: 'YouTube', icon: Youtube, color: 'text-red-700 bg-red-50 border-red-200 hover:bg-red-100', url: 'https://www.youtube.com/@toolvinesofficial' },
              { name: 'X (Twitter)', icon: Twitter, color: 'text-slate-800 bg-slate-100 border-slate-350 hover:bg-slate-200', url: 'https://x.com/toolvines' },
            ].map((soc) => {
              const Icon = soc.icon;
              return (
                <a
                  key={soc.name}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all min-h-16 ${soc.color}`}
                >
                  <Icon className="h-5 w-5 mb-1.5" />
                  <span className="text-[10px] font-bold leading-tight">{soc.name}</span>
                </a>
              );
            })}
          </div>
        </section>

        {/* Commitment Statement */}
        <section className="rounded-2xl border border-indigo-100 bg-indigo-50/30 p-6 flex flex-col sm:flex-row gap-4 items-center">
          <HeartHandshake className="h-8 w-8 text-indigo-650 shrink-0" />
          <div className="text-center sm:text-left space-y-1">
            <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">Our Trust Guarantee</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Every formula, converter rate, and file parsing module on ToolVines is strictly open for validation. All calculations run with zero-tracking server models, supported by standard secure SSL/HTTPS encryption protocol.
            </p>
          </div>
        </section>

      </div>
    </main>
  );
}
