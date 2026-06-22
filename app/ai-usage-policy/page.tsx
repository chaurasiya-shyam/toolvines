import type { Metadata } from 'next';
import Link from 'next/link';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'AI Usage Policy',
  description: 'Understand how ToolVines leverages AI systems, handles text inputs, protects user data, and complies with privacy-first standards.',
  alternates: {
    canonical: `${SITE_URL}/ai-usage-policy`,
  },
};

export default function AiUsagePolicyPage() {
  return (
    <main className="min-h-[75vh] bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-16">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs space-y-8">
          
          <header className="border-b border-slate-200 pb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-650">Compliance</p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">AI Usage Policy</h1>
            <p className="mt-2 text-xs text-slate-500 font-medium">Last updated: June 22, 2026</p>
          </header>

          <div className="space-y-6 text-xs sm:text-sm text-slate-650 leading-relaxed">
            
            <section className="space-y-2">
              <h2 className="text-base font-black text-slate-900">1. Overview</h2>
              <p>
                ToolVines integrates intelligent algorithms to assist in search, metadata generation, and contextual recommendation workflows. This policy defines how artificial intelligence (AI) models interact with your data, what endpoints are used, and how your privacy is protected.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-black text-slate-900">2. Privacy &amp; Data Input Handling</h2>
              <p>
                A core commitment of the ToolVines platform is data privacy. When using our standard utilities, the following policies apply:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>
                  <strong>No Model Training:</strong> ToolVines does not send your input files, converted texts, or calculator values to public model providers for training purposes.
                </li>
                <li>
                  <strong>Client-Side Execution:</strong> Most image processing, document cases, and math calculations operate entirely client-side. The browser itself handles the calculations, meaning your raw documents and images never touch our servers, let alone any external AI model.
                </li>
                <li>
                  <strong>Anonymized Requests:</strong> If you interact with an explicit AI-powered tool (like the Blog Title Generator), request payloads are forwarded anonymously via secure API proxies. No identifying cookies, IPs, or local workspace logs are coupled with the model request.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-black text-slate-900">3. Verification and Model Accuracy</h2>
              <p>
                Generative AI tools can occasionally create &quot;hallucinations&quot; or produce text patterns that contain factual deviations. ToolVines labels all AI-augmented outputs with detailed notices, recommending that users double-check any outputs involving critical numbers, software code compiling, or formal copywriting.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-black text-slate-900">4. Policy Updates and Inquiries</h2>
              <p>
                As AI capabilities evolve, we audit and update our proxies to maintain alignment with privacy standards. For details or compliance questions, please contact our software architecture team at{' '}
                <a href="mailto:contact@toolvines.com" className="text-indigo-600 font-bold hover:underline">
                  contact@toolvines.com
                </a>.
              </p>
            </section>

          </div>

        </article>
      </div>
    </main>
  );
}
