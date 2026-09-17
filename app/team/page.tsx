import type { Metadata } from 'next';
import { Cpu, Code2, Network, UserCheck } from 'lucide-react';
import { Linkedin } from '@/components/social-icons';
import { getSiteUrl } from '@/lib/site-url';
import { AINetworkBg } from '@/components/ui/ai-network-bg';
import { Card3DTilt } from '@/components/effects/Card3DTilt';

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
            'name': 'Team',
            'item': `${SITE_URL}/team`
          }
        ]
      }
    ]
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-16 text-slate-900 dark:text-white">
      {/* 3D Cosmic Background */}
      <AINetworkBg />

      {/* Radial ambient glow */}
      <div className="pointer-events-none absolute -left-20 top-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-1/2 h-80 w-80 rounded-full bg-purple-500/15 blur-3xl" />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }} />

      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">

        {/* Intro */}
        <section className="text-center max-w-3xl mx-auto space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">Our People</p>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight sm:text-5xl">Meet the Team</h1>
          <p className="text-base text-slate-500 dark:text-slate-350 leading-relaxed font-medium">
            The core team at NeelStack Solutions Private Limited managing, designing, and operating ToolVines to provide browser-local productivity utilities for users worldwide.
          </p>
        </section>

        {/* Detailed Team profiles */}
        <section className="space-y-6">

          {/* Neelam */}
          <Card3DTilt intensity={5}>
            <div className="card-spotlight rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 sm:p-8 pb-8 sm:pb-9 shadow-md group hover:border-indigo-300 dark:hover:border-indigo-600/80 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2 text-left">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200/80 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400">
                      <UserCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Neelam Chaurasiya</h2>
                      <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">Business Analyst</p>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-350 max-w-2xl font-medium pt-1">
                    Focused on operations, business strategy, product analytics, and company growth.
                  </p>
                </div>
                <div className="shrink-0 pt-2 sm:pt-0">
                  <a
                    href="https://www.linkedin.com/in/neelam-chaurasiya-b39881418"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-700 text-xs font-bold transition shadow-2xs"
                  >
                    <Linkedin className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /> Connect on LinkedIn
                  </a>
                </div>
              </div>
            </div>
          </Card3DTilt>

          {/* Shyam */}
          <Card3DTilt intensity={5}>
            <div className="card-spotlight rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 sm:p-8 pb-8 sm:pb-9 shadow-md group hover:border-indigo-300 dark:hover:border-indigo-600/80 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2 text-left">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200/80 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400">
                      <Code2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Shyam Chaurasiya</h2>
                      <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">Engineering Lead</p>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-350 max-w-2xl font-medium pt-1">
                    Responsible for product architecture, 3D WebGL interfaces, software engineering, and technology strategy.
                  </p>
                </div>
                <div className="shrink-0 pt-2 sm:pt-0">
                  <a
                    href="https://www.linkedin.com/in/shyamssc"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-700 text-xs font-bold transition shadow-2xs"
                  >
                    <Linkedin className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /> Connect on LinkedIn
                  </a>
                </div>
              </div>
            </div>
          </Card3DTilt>

          {/* Vishnu */}
          <Card3DTilt intensity={5}>
            <div className="card-spotlight rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 sm:p-8 pb-8 sm:pb-9 shadow-md group hover:border-indigo-300 dark:hover:border-indigo-600/80 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2 text-left">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200/80 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400">
                      <Network className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Vishnu Chaurasiya</h2>
                      <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">Senior Developer</p>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-350 max-w-2xl font-medium pt-1">
                    Responsible for high-performance frontend interfaces, client-side data pipelines, and system reliability.
                  </p>
                </div>
                <div className="shrink-0 pt-2 sm:pt-0">
                  <a
                    href="https://www.linkedin.com/in/vishnu-chaurasiya-1210-"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-700 text-xs font-bold transition shadow-2xs"
                  >
                    <Linkedin className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /> Connect on LinkedIn
                  </a>
                </div>
              </div>
            </div>
          </Card3DTilt>

        </section>

        {/* Technical Architecture overview */}
        <Card3DTilt intensity={4}>
          <section className="card-spotlight rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 sm:p-8 pb-8 sm:pb-9 space-y-6 shadow-md">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Our Technical Philosophy</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">How our team designs ToolVines for maximal efficiency, speed, and privacy.</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-3 text-xs leading-relaxed text-slate-600 dark:text-slate-350 font-medium">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-extrabold">
                  <Code2 className="h-4.5 w-4.5" />
                  <span>Client-Side Compilation</span>
                </div>
                <p>Whenever you compress an image or convert text cases, processing executes inside your browser sandbox using JavaScript and WebAssembly, bypassing server pipelines entirely to keep file data private.</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-extrabold">
                  <Network className="h-4.5 w-4.5" />
                  <span>Edge Web Architecture</span>
                </div>
                <p>We leverage Next.js App Router optimized across worldwide edge networks, delivering sub-second initial loads, micro-payload footprints, and smooth 60fps animations.</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-extrabold">
                  <Cpu className="h-4.5 w-4.5" />
                  <span>AI &amp; Interactive Shaders</span>
                </div>
                <p>Interactive 3D particle mesh grids and dynamic physics run directly on device GPUs, providing instant tactile visual feedback without slowing down computation threads.</p>
              </div>
            </div>
          </section>
        </Card3DTilt>

      </div>
    </main>
  );
}
