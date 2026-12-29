import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';
import Link from 'next/link';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = buildPageMetadata({
  title: 'AI Usage Policy',
  description: 'Understand how ToolVines leverages AI systems, handles text inputs, protects user data, and complies with privacy-first standards.',
  canonicalPath: '/ai-usage-policy',
  ogAlt: 'AI Usage Policy',
});

export default function AiUsagePolicyPage() {
  return (
    <main className="min-h-[75vh] bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-16">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs space-y-8">
          
          <header className="border-b border-slate-200 pb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-650">Compliance</p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">AI Usage Policy</h1>
            <p className="mt-2 text-xs text-slate-500 font-medium">Last updated: June 22, 2026</p>
          </header>

          <div className="space-y-6 text-xs sm:text-sm text-slate-650 leading-relaxed">
            
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">1. Overview</h2>
              <p>
                ToolVines integrates intelligent algorithms to assist in search, metadata generation, and contextual recommendation workflows. This policy defines how artificial intelligence (AI) models interact with your data, what endpoints are used, and how your privacy is protected.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">2. Privacy &amp; Data Input Handling</h2>
              <p>
                A core commitment of the ToolVines platform is data privacy. When using our standard utilities, the following policies apply:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>
                  <strong>No Model Training:</strong> Cloud AI tools process text via <strong>Amazon Bedrock (India / APAC inference endpoints)</strong> over encrypted TLS connections. Per AWS Bedrock data-privacy guarantees, your API inputs and outputs are never stored permanently or used by AWS or model providers for training.
                </li>
                <li>
                  <strong>Client-Side Execution:</strong> Image processing, PDF manipulation, calculators, and developer utilities operate locally in your browser. Your files and images never leave your device for those tools.
                </li>
                <li>
                  <strong>Scoped Caching &amp; Quota Protection:</strong> Only non-personal deterministic utilities (like SQL/formula/tag formatting) are transiently cached; private writing tools (emails, cover letters, meeting transcripts, OCR formatting) and multi-turn chat sessions bypass shared caching completely. Rate limits use SHA-256 hashed IPs (20 free requests/day).
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">3. Verification and Model Accuracy</h2>
              <p>
                Generative AI tools can occasionally create &quot;hallucinations&quot; or produce text patterns that contain factual deviations. ToolVines labels all AI-augmented outputs with detailed notices, recommending that users double-check any outputs involving critical numbers, software code compiling, or formal copywriting.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">4. Policy Updates and Inquiries</h2>
              <p>
                As AI capabilities evolve, we audit and update our proxies to maintain alignment with privacy standards. For details or compliance questions, please contact our software architecture team at{' '}
                <a href="mailto:contact@neelstack.com" className="text-indigo-600 font-bold hover:underline">
                  contact@neelstack.com
                </a>.
              </p>
            </section>

          </div>

        </article>
      </div>
    </main>
  );
}
