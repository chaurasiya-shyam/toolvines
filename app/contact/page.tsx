import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, Clock, ShieldCheck, HelpCircle } from 'lucide-react';
import { Linkedin, Facebook, Instagram, Youtube, Twitter } from '@/components/social-icons';
import { getSiteUrl } from '@/lib/site-url';
import { AINetworkBg } from '@/components/ui/ai-network-bg';
import { Card3DTilt } from '@/components/effects/Card3DTilt';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Contact ToolVines Support',
  description: 'Reach out to the ToolVines support team for questions, feature requests, partnership queries, or site feedback.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Contact ToolVines | Customer Support & Feedback',
    description: 'Get in touch with us. We respond to support inquiries, bug reports, and suggestions within 24 to 48 hours.',
    url: '/contact',
    siteName: 'ToolVines',
    type: 'website',
  },
};

export default function ContactPage() {
  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ContactPage',
        '@id': `${SITE_URL}/contact/#webpage`,
        'url': `${SITE_URL}/contact`,
        'name': 'Contact ToolVines Support',
        'description': 'Contact page for ToolVines customer support, feedback, and technical inquiries.'
      },
      {
        '@type': 'Organization',
        'name': 'ToolVines',
        'url': SITE_URL,
        'logo': `${SITE_URL}/logo.png`,
        'contactPoint': {
          '@type': 'ContactPoint',
          'email': 'contact@neelstack.com',
          'contactType': 'customer support',
          'availableLanguage': 'English'
        }
      }
    ]
  };

  return (
    <main className="relative min-h-[80vh] overflow-hidden bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-16 text-slate-900 dark:text-white">
      {/* 3D Dynamic Ambient Network Background */}
      <AINetworkBg />

      {/* Radial soft glow spotlights */}
      <div className="pointer-events-none absolute -left-20 top-20 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-20 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }} />

      <div className="relative z-10 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Main Grid */}
        <div className="grid gap-6 md:grid-cols-12">
          
          {/* Left panel: Email and support stats */}
          <div className="md:col-span-7">
            <Card3DTilt intensity={4} className="h-full">
              <div className="card-spotlight h-full rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 sm:p-8 pb-8 sm:pb-9 space-y-6 shadow-md">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">Get In Touch</p>
                  <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white tracking-tight">Contact Support</h1>
                  <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-350">
                    Have questions about our tools, spotted a bug, or want to suggest a new calculator? Send us an email and we will review it immediately.
                  </p>
                </div>

                {/* Email Card */}
                <Card3DTilt intensity={6}>
                  <div className="card-spotlight rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/40 p-5 pb-5.5 flex items-start gap-4">
                    <Mail className="h-6 w-6 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-300 tracking-wider">Official Email Address</p>
                      <a
                        href="mailto:contact@neelstack.com"
                        className="block text-base sm:text-lg font-black text-indigo-700 dark:text-indigo-300 hover:underline hover:text-indigo-900 dark:hover:text-indigo-200"
                      >
                        contact@neelstack.com
                      </a>
                    </div>
                  </div>
                </Card3DTilt>

                {/* Support Commitments */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Card3DTilt intensity={5}>
                    <div className="card-spotlight h-full p-4 pb-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/70 bg-slate-50/60 dark:bg-slate-950/50 flex items-start gap-3">
                      <Clock className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">24-48h Response</h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">We reply to support requests and bug filings within two business days.</p>
                      </div>
                    </div>
                  </Card3DTilt>

                  <Card3DTilt intensity={5}>
                    <div className="card-spotlight h-full p-4 pb-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/70 bg-slate-50/60 dark:bg-slate-950/50 flex items-start gap-3">
                      <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">Secure Processing</h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Our pages utilize HTTPS encryption to safeguard transmission data.</p>
                      </div>
                    </div>
                  </Card3DTilt>
                </div>
              </div>
            </Card3DTilt>
          </div>

          {/* Right panel: Social connections */}
          <div className="md:col-span-5 flex flex-col gap-6">
            
            {/* Connect Section */}
            <Card3DTilt intensity={4} className="flex-1">
              <div className="card-spotlight h-full rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 pb-7.5 shadow-md flex flex-col space-y-4">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    Connect With Us
                  </h2>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Follow our profiles for product releases and news updates.</p>
                </div>

                <div className="space-y-2.5">
                  {[
                    { name: 'LinkedIn Company', icon: Linkedin, color: 'hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 border-slate-200 dark:border-slate-800', url: 'https://www.linkedin.com/company/neelstack' },
                    { name: 'Facebook Page', icon: Facebook, color: 'hover:text-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 border-slate-200 dark:border-slate-800', url: 'https://www.facebook.com/neelstack' },
                    { name: 'Instagram', icon: Instagram, color: 'hover:text-pink-700 hover:bg-pink-50 dark:hover:bg-pink-950/40 border-slate-200 dark:border-slate-800', url: 'https://www.instagram.com/neelstack' },
                    { name: 'YouTube', icon: Youtube, color: 'hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 border-slate-200 dark:border-slate-800', url: 'https://www.youtube.com/@neelstack' },
                    { name: 'X (Twitter)', icon: Twitter, color: 'hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800', url: 'https://x.com/neelstack' },
                  ].map((soc) => {
                    const Icon = soc.icon;
                    return (
                      <a
                        key={soc.name}
                        href={soc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center gap-3 p-3 rounded-xl border text-xs font-bold text-slate-700 dark:text-slate-300 transition ${soc.color}`}
                      >
                        <Icon className="h-4.5 w-4.5 shrink-0" />
                        <span>{soc.name}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            </Card3DTilt>

            {/* Quick links card */}
            <Card3DTilt intensity={4}>
              <div className="card-spotlight rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 pb-7 shadow-md space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-550 dark:text-slate-400 flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-slate-500 dark:text-slate-400" /> Looking for Tools?
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Most tool computations are processed instantly in your browser. Visit our directory to get started.
                </p>
                <Link
                  href="/tools"
                  className="block w-full text-center py-2.5 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-extrabold hover:bg-indigo-600 dark:hover:bg-indigo-600 transition shadow-xs"
                >
                  Browse All Tools
                </Link>
              </div>
            </Card3DTilt>

          </div>

        </div>

      </div>
    </main>
  );
}
