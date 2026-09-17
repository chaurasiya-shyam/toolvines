import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, Zap, Sparkles, HeartHandshake } from 'lucide-react';
import { Linkedin, Facebook, Instagram, Youtube, Twitter } from '@/components/social-icons';
import { getSiteUrl } from '@/lib/site-url';
import { Card3DTilt } from '@/components/effects/Card3DTilt';
import { AINetworkBg } from '@/components/ui/ai-network-bg';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'About ToolVines',
  description: 'Meet the team behind ToolVines, a browser-first productivity platform developed and maintained by NeelStack Solutions Private Limited.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About ToolVines | Productivity Tools Platform',
    description: 'Learn about our mission, co-founder, and technology stack powering privacy-first online tools.',
    url: '/about',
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

export default function AboutPage() {
  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/about/#organization`,
        'name': 'NeelStack Solutions Private Limited',
        'url': 'https://neelstack.com',
        'logo': `${SITE_URL}/logo.png`,
        'description': 'NeelStack Solutions Private Limited is an enterprise software and AI solutions company, developer of ToolVines, NaukariMitra, SarkariMitra, and DhruvaOS.',
        'sameAs': [
          'https://www.linkedin.com/company/neelstack',
          'https://www.facebook.com/toolvines',
          'https://www.instagram.com/_neelstack',
          'https://www.youtube.com/@neelstack',
          'https://x.com/neelstack'
        ]
      },
      {
        '@type': 'Person',
        'name': 'Neelam Chaurasiya',
        'jobTitle': 'Business Analyst',
        'worksFor': {
          '@type': 'Organization',
          'name': 'NeelStack Solutions Private Limited'
        },
        'sameAs': 'https://www.linkedin.com/in/neelam-chaurasiya-b39881418'
      },
      {
        '@type': 'Person',
        'name': 'Shyam Chaurasiya',
        'jobTitle': 'Engineering Lead',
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
            'name': 'About Us',
            'item': `${SITE_URL}/about`
          }
        ]
      }
    ]
  };

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/20 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }} />

      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">

        {/* Core Company Identity */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-8 shadow-md sm:p-10 pb-9 sm:pb-11 space-y-6">
          {/* 3D Celestial Shockwave Engine */}
          <AINetworkBg />

          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />
          <div className="relative z-10 border-b border-slate-100 dark:border-slate-800 pb-6">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-indigo-650 dark:text-indigo-400">Company Profile</p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">About ToolVines</h1>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 font-medium">
              ToolVines is a browser-first productivity platform developed and maintained by NeelStack Solutions Private Limited, offering AI-powered tools, PDF utilities, image processing tools, calculators, converters, and productivity solutions designed to help users complete everyday digital tasks quickly and efficiently.
            </p>
          </div>

          <div className="relative z-10 grid gap-6 sm:grid-cols-3">
            <Card3DTilt intensity={6} className="h-full">
              <div className="card-spotlight h-full p-5 pb-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-md bg-white/70 dark:bg-slate-950/50 flex flex-col justify-between shadow-2xs hover:shadow-indigo-500/10 hover:-translate-y-0.5 transition-all">
                <ShieldCheck className="h-6 w-6 text-indigo-600 dark:text-indigo-400 mb-2" />
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-850 dark:text-slate-200 tracking-wider">Privacy First</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">Browser-focused client-side execution leaves files locally secure on your machine.</p>
                </div>
              </div>
            </Card3DTilt>

            <Card3DTilt intensity={6} className="h-full">
              <div className="card-spotlight h-full p-5 pb-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-md bg-white/70 dark:bg-slate-950/50 flex flex-col justify-between shadow-2xs hover:shadow-cyan-500/10 hover:-translate-y-0.5 transition-all">
                <Zap className="h-6 w-6 text-cyan-600 dark:text-cyan-400 mb-2" />
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-850 dark:text-slate-200 tracking-wider">High Velocity</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">Direct-action templates bypass signup barriers, getting work done immediately.</p>
                </div>
              </div>
            </Card3DTilt>

            <Card3DTilt intensity={6} className="h-full">
              <div className="card-spotlight h-full p-5 pb-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-md bg-white/70 dark:bg-slate-950/50 flex flex-col justify-between shadow-2xs hover:shadow-emerald-500/10 hover:-translate-y-0.5 transition-all">
                <Sparkles className="h-6 w-6 text-emerald-600 dark:text-emerald-400 mb-2" />
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-850 dark:text-slate-200 tracking-wider">Precision Audits</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">Formulas and ratios are calibrated continuously against official data sources.</p>
                </div>
              </div>
            </Card3DTilt>
          </div>
        </section>

        {/* Meet the Team Section */}
        <section className="space-y-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">Meet the Team</h2>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1.5 font-medium">
              The engineers, designers, and operators driving simplicity and performance for digital task workflows globally.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Neelam */}
            <Card3DTilt intensity={6} className="h-full">
              <div className="card-spotlight h-full relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-6 pb-7.5 shadow-xs flex flex-col justify-between text-center group hover:border-indigo-400 hover:shadow-md hover:-translate-y-1 transition-all">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10 space-y-4">
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">Neelam Chaurasiya</h3>
                    <p className="text-xs text-indigo-650 dark:text-indigo-400 font-extrabold mt-0.5">Business Analyst</p>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 text-justify font-medium">
                    Focused on operations, business strategy and company growth.
                  </p>
                </div>
                <div className="relative z-10 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <a
                    href="https://www.linkedin.com/in/neelam-chaurasiya-b39881418"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                  >
                    <Linkedin className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    Connect on LinkedIn
                  </a>
                </div>
              </div>
            </Card3DTilt>

            {/* Shyam */}
            <Card3DTilt intensity={6} className="h-full">
              <div className="card-spotlight h-full relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-6 pb-7.5 shadow-xs flex flex-col justify-between text-center group hover:border-indigo-400 hover:shadow-md hover:-translate-y-1 transition-all">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10 space-y-4">
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">Shyam Chaurasiya</h3>
                    <p className="text-xs text-indigo-650 dark:text-indigo-400 font-extrabold mt-0.5">Engineering Lead</p>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 text-justify font-medium">
                    Responsible for product architecture, software engineering and technology strategy.
                  </p>
                </div>
                <div className="relative z-10 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <a
                    href="https://www.linkedin.com/in/shyamssc"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                  >
                    <Linkedin className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    Connect on LinkedIn
                  </a>
                </div>
              </div>
            </Card3DTilt>

            {/* Vishnu */}
            <Card3DTilt intensity={6} className="h-full">
              <div className="card-spotlight h-full relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-6 pb-7.5 shadow-xs flex flex-col justify-between text-center group hover:border-indigo-400 hover:shadow-md hover:-translate-y-1 transition-all">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10 space-y-4">
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">Vishnu Chaurasiya</h3>
                    <p className="text-xs text-indigo-650 dark:text-indigo-400 font-extrabold mt-0.5">Senior Developer</p>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 text-justify font-medium">
                    Responsible for high-performance frontend interfaces, backend features, and system reliability.
                  </p>
                </div>
                <div className="relative z-10 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <a
                    href="https://www.linkedin.com/in/vishnu-chaurasiya-1210-"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                  >
                    <Linkedin className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    Connect on LinkedIn
                  </a>
                </div>
              </div>
            </Card3DTilt>
          </div>

          <div className="text-center pt-2">
            <Link
              href="/team"
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-650 dark:text-indigo-400 hover:text-indigo-800 transition"
            >
              Learn more about our team and technology →
            </Link>
          </div>
        </section>

        {/* Architectural Transparency & Security Principles */}
        <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/70 p-8 shadow-xs sm:p-10 space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-650 dark:text-indigo-400">Security & Architecture</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">Zero-Log Client-Side Architecture</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Browser Sandbox Execution
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Unlike legacy online converter sites that upload your PDFs and photos to cloud storage buckets, ToolVines compiles image, document, and vector operations into HTML5 Canvas, WebAssembly, and local JavaScript threads. Your raw files never transmit over the network.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-amber-500" />
                Zero Watermarks &amp; Unlimited Access
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                We believe utility tools should be honest and friction-free. We do not inject branding watermarks into exported images or PDFs, and we do not enforce artificial daily usage paywalls for basic file operations.
              </p>
            </div>
          </div>
        </section>

        {/* Connect With Us / Social Channels */}
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">Connect With Us</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Follow our channels for product announcements, server changelogs, and tool tips.</p>
          </div>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { name: 'LinkedIn', icon: Linkedin, color: 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/60', url: 'https://www.linkedin.com/company/neelstack' },
              { name: 'Facebook', icon: Facebook, color: 'text-blue-800 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/50 hover:bg-blue-100/50', url: 'https://www.facebook.com/toolvines' },
              { name: 'Instagram', icon: Instagram, color: 'text-pink-700 dark:text-pink-400 bg-pink-50 dark:bg-pink-950/40 border-pink-200 dark:border-pink-900/60 hover:bg-pink-100', url: 'https://www.instagram.com/_neelstack' },
              { name: 'YouTube', icon: Youtube, color: 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/60 hover:bg-red-100', url: 'https://www.youtube.com/@neelstack' },
              { name: 'X (Twitter)', icon: Twitter, color: 'text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border-slate-350 dark:border-slate-700 hover:bg-slate-200', url: 'https://x.com/neelstack' },
            ].map((soc) => {
              const Icon = soc.icon;
              return (
                <Card3DTilt key={soc.name} intensity={4} className="h-full">
                  <a
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all min-h-16 ${soc.color}`}
                  >
                    <Icon className="h-5 w-5 mb-1.5" />
                    <span className="text-[10px] font-bold leading-tight">{soc.name}</span>
                  </a>
                </Card3DTilt>
              );
            })}
          </div>
        </section>

        {/* Commitment Statement */}
        <section className="rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/30 dark:bg-indigo-950/20 p-6 flex flex-col sm:flex-row gap-4 items-center">
          <HeartHandshake className="h-8 w-8 text-indigo-650 dark:text-indigo-400 shrink-0" />
          <div className="text-center sm:text-left space-y-1">
            <h3 className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider">Our Trust Guarantee</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
              Every formula, converter rate, and file parsing module on ToolVines is strictly open for validation. All calculations run with zero-tracking server models, supported by standard secure SSL/HTTPS encryption protocol.
            </p>
          </div>
        </section>

      </div>
    </main>
  );
}

