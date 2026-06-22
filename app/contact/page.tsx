import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, Clock, ShieldCheck, HelpCircle } from 'lucide-react';
import { Linkedin, Facebook, Instagram, Youtube, Twitter } from '@/components/social-icons';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Contact ToolVines Support',
  description: 'Reach out to the ToolVines support team for questions, feature requests, partnership queries, or site feedback.',
  alternates: {
    canonical: `${SITE_URL}/contact`,
  },
  openGraph: {
    title: 'Contact ToolVines | Customer Support & Feedback',
    description: 'Get in touch with us. We respond to support inquiries, bug reports, and suggestions within 24 to 48 hours.',
    url: `${SITE_URL}/contact`,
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
          'email': 'contact@toolvines.com',
          'contactType': 'customer support',
          'availableLanguage': 'English'
        }
      }
    ]
  };

  return (
    <main className="min-h-[80vh] bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }} />

      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Main Grid */}
        <div className="grid gap-6 md:grid-cols-12">
          
          {/* Left panel: Email and support stats */}
          <div className="md:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-650">Get In Touch</p>
              <h1 className="mt-2 text-3xl font-black text-slate-900 tracking-tight">Contact Support</h1>
              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600">
                Have questions about our tools, spotted a bug, or want to suggest a new calculator? Send us an email and we will review it immediately.
              </p>
            </div>

            {/* Email Card */}
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5 flex items-start gap-4">
              <Mail className="h-6 w-6 text-indigo-650 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-indigo-700 tracking-wider">Official Email Address</p>
                <a
                  href="mailto:contact@toolvines.com"
                  className="block text-base sm:text-lg font-black text-indigo-750 hover:underline hover:text-indigo-900"
                >
                  contact@toolvines.com
                </a>
              </div>
            </div>

            {/* Support Commitments */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex items-start gap-3">
                <Clock className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-bold text-slate-800">24-48h Response</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">We reply to support requests and bug filings within two business days.</p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-bold text-slate-800">Secure Processing</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Our pages utilize HTTPS encryption to safeguard transmission data.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right panel: Social connections */}
          <div className="md:col-span-5 flex flex-col gap-6">
            
            {/* Connect Section */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex-1 space-y-4">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  Connect With Us
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">Follow our profiles for product releases and news updates.</p>
              </div>

              <div className="space-y-2.5">
                {[
                  { name: 'LinkedIn Company', icon: Linkedin, color: 'hover:text-blue-700 hover:bg-blue-50 border-slate-200', url: 'https://www.linkedin.com/company/toolvines' },
                  { name: 'Facebook Page', icon: Facebook, color: 'hover:text-blue-800 hover:bg-blue-50 border-slate-200', url: 'https://www.facebook.com/toolvines' },
                  { name: 'Instagram', icon: Instagram, color: 'hover:text-pink-700 hover:bg-pink-50 border-slate-200', url: 'https://www.instagram.com/toolvines' },
                  { name: 'YouTube', icon: Youtube, color: 'hover:text-red-700 hover:bg-red-50 border-slate-200', url: 'https://www.youtube.com/@toolvinesofficial' },
                  { name: 'X (Twitter)', icon: Twitter, color: 'hover:text-slate-800 hover:bg-slate-100 border-slate-200', url: 'https://x.com/toolvines' },
                ].map((soc) => {
                  const Icon = soc.icon;
                  return (
                    <a
                      key={soc.name}
                      href={soc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex items-center gap-3 p-3 rounded-xl border text-xs font-bold text-slate-700 transition ${soc.color}`}
                    >
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                      <span>{soc.name}</span>
                    </a>
                  );
                })}
              </div>
            </div>

            {/* Quick links card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-550 flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-slate-500" /> Looking for Tools?
              </h3>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Most tool computations are processed instantly in your browser. Visit our directory to get started.
              </p>
              <Link
                href="/tools"
                className="block w-full text-center py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition"
              >
                Browse All Tools
              </Link>
            </div>

          </div>

        </div>

      </div>
    </main>
  );
}
