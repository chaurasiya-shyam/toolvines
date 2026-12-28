import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'Read the ToolVines Terms of Service for acceptable use, responsibilities, service limits, and legal terms.',
  alternates: {
    canonical: '/terms',
  },
  openGraph: {
    title: 'Terms of Service | ToolVines',
    description:
      'Understand the terms for using ToolVines online tools and website services.',
    url: '/terms',
    siteName: 'ToolVines',
    type: 'article',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ToolVines Terms of Service',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms of Service | ToolVines',
    description:
      'Understand the terms for using ToolVines online tools and website services.',
    images: ['/og-image.png'],
  },
};

const updatedOn = 'December 28, 2026';

export default function TermsPage() {
  return (
    <main className="min-h-[70vh] bg-linear-to-b from-slate-50 via-white to-cyan-50 py-14">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="border-b border-slate-200 pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">Legal</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Terms of Service</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
               These Terms of Service govern your use of ToolVines, owned and operated by NeelStack Solutions Private Limited, and its online tools.
            </p>
            <p className="mt-2 text-xs font-medium text-slate-500">Last updated: {updatedOn}</p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700">
            <section>
              <h2 className="text-lg font-semibold text-slate-900">1. Acceptance of Terms</h2>
              <p className="mt-2">
                By accessing or using ToolVines, you agree to these Terms of Service. If you do not agree, do not use the services.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">2. Use of Services</h2>
              <p className="mt-2">
                ToolVines offers online utilities for lawful, personal, educational, and business use. You may use tools within
                reasonable usage limits and in compliance with applicable laws.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">3. User Responsibilities &amp; Prohibited Uses</h2>
              <p className="mt-2">You are responsible for any files, parameters, or text you input or process through our tools. In addition, you explicitly agree not to:</p>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                <li>Use automated tools, scrapers, crawlers, or bots to harvest data, content, or results from ToolVines.</li>
                <li>Abuse our APIs or bypass rate limits (e.g. by making excessive requests to our proxy/cached endpoints).</li>
                <li>Frame, inline link, or embed ToolVines&apos; tools inside other websites or applications without our prior written consent.</li>
                <li>Redistribute or commercially exploit the underlying code, assets, or bundled tool structures.</li>
                <li>Use the service for any unlawful, harmful, defamatory, or abusive activity.</li>
              </ul>
              <p className="mt-2">You must retain your own backups of files processed on the website, as we do not store user files on our servers.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">3a. Assisted Forms and Image Preparation</h2>
              <p className="mt-2">ToolVines Form Assistant is a user-controlled helper, not a government filing service, identity verifier or official representative. Only use it on forms you are authorized to complete and where permitted by the site. Suggestions may be incomplete or wrong: review the documents, every field, and the destination before filling, then personally complete declarations, authentication, payment and submission. We do not guarantee an application&apos;s acceptance or eligibility. Do not use the tools to falsify documents, impersonate others, bypass access controls, or manipulate benefits. The ChatGPT Image Studio is for ordinary non-sensitive images only; restricted identifiers, secrets, protected medical records and payment-card data are outside its scope.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">4. Intellectual Property</h2>
              <p className="mt-2">
                ToolVines branding, UI design, site content, and underlying software are the property of NeelStack Solutions Private Limited and are protected by applicable intellectual property laws.
                You retain ownership of your original input content.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">5. Third-Party Content &amp; APIs</h2>
              <p className="mt-2">
                Some tool features display data or images pulled from public third-party APIs (including NASA Open APIs, exchange rates APIs, country databases, and holiday schedules). ToolVines does not own this third-party content and makes no representations regarding its accuracy, availability, or suitability for any purpose. All third-party trademarks and content are copyright of their respective owners.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">6. Service Availability &amp; Modifications</h2>
              <p className="mt-2">
                We aim for reliable availability but do not guarantee uninterrupted access. Features may be updated, modified, or removed as
                part of normal product evolution and maintenance.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">7. Disclaimer of Professional Advice &amp; Warranties</h2>
              <p className="mt-2">
                <strong>No Financial, Legal, or Professional Advice:</strong> The results generated by our calculators (including inflation, compound interest, business days, and other tools) are provided for informational and educational purposes only. They do not constitute financial, legal, investment, or other professional advice. You should consult a qualified professional before making any financial or legal decisions.
              </p>
              <p className="mt-2">
                ToolVines is provided on an &quot;as is&quot; and &quot;as available&quot; basis without warranties of any kind, express or implied, including
                merchantability, fitness for a particular purpose, or non-infringement.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">8. Limitation of Liability</h2>
              <p className="mt-2">
                To the fullest extent permitted by law, ToolVines and its operators are not liable for indirect, incidental, special,
                consequential, or punitive damages, or loss of data, revenue, or business arising from service use.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">9. Governing Law &amp; Jurisdiction</h2>
              <p className="mt-2">
                These Terms of Service, and any disputes arising out of or related to them or your use of the website, shall be governed by and construed in accordance with the laws of India, without regard to conflict of laws principles. ToolVines is operated by NeelStack Solutions Private Limited, and you agree to submit to the exclusive jurisdiction of the competent courts in India to resolve any such disputes.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">10. Changes to Terms</h2>
              <p className="mt-2">
                We may revise these terms when legal, product, or operational requirements change. Updated terms will be posted on this
                page with a revised &quot;Last updated&quot; date.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">11. Contact Information</h2>
              <p className="mt-2">For questions about these terms, contact:</p>
              <a
                href="mailto:contact@neelstack.com"
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-indigo-700 underline decoration-indigo-300 decoration-2 underline-offset-4 hover:text-indigo-800"
              >
                contact@neelstack.com
              </a>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
