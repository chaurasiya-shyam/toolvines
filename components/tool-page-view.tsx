import Link from 'next/link';
import { LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import type { Tool } from '@/lib/mock-data';
import { faqs, getRelatedTools } from '@/lib/mock-data';
import { ToolInterface } from '@/components/tool-interface';

function featureByFamily(tool: Tool) {
  const map: Record<Tool['family'], string[]> = {
    image: ['Upload and preview workflow', 'Resolution and output controls', 'Download-ready output'],
    pdf: ['Batch file preparation', 'Page-range controls', 'Workflow summary export'],
    document: ['Text-first editing area', 'Real-time content analytics', 'One-click copyable output'],
    ai: ['Input and output side-by-side', 'Tone control presets', 'Fast in-browser generation'],
    calculator: ['Simple numeric inputs', 'Instant computed results', 'Mobile-friendly controls'],
    utility: ['Developer-friendly input/output', 'Syntax-safe formatting', 'Quick copy workflow'],
  };

  return map[tool.family];
}

function seoParagraph(tool: Tool) {
  return `${tool.name} on ToolVines is built for direct, browser-based workflows. Open the page, use the interface immediately, and export your output with minimal friction. This tool belongs to ${tool.category} and is designed with responsive controls, clear accessibility labels, and practical defaults for daily use.`;
}

export function ToolPageView({ tool }: { tool: Tool }) {
  const relatedTools = getRelatedTools(tool, 3);
  const features = featureByFamily(tool);

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.slice(0, 4).map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <main className="min-h-screen py-8 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className="mb-5 text-sm text-slate-500" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="hover:text-indigo-600">Home</Link></li>
            <li>/</li>
            <li><Link href="/categories" className="hover:text-indigo-600">Categories</Link></li>
            <li>/</li>
            <li><Link href={`/categories/${tool.categoryId}`} className="hover:text-indigo-600">{tool.category}</Link></li>
            <li>/</li>
            <li className="text-slate-700">{tool.name}</li>
          </ol>
        </nav>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="mb-3 inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                {tool.category}
              </p>
              <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">{tool.name}</h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">{tool.fullDescription}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="space-y-2 text-sm font-semibold text-slate-700">
                <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  Browser-based workflow
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Clear, practical controls
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
                  <LockKeyhole className="h-4 w-4 text-cyan-600" />
                  No sign-up required
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">Designed for direct use without extra steps or inflated trust claims.</p>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="mb-4 text-2xl font-bold text-slate-900">Tool Interface</h2>
          <ToolInterface tool={tool} />
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">Features</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {features.map((feature) => (
              <div key={feature} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                {feature}
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">FAQ</h2>
          <div className="mt-4 divide-y divide-slate-200">
            {faqs.slice(0, 4).map((faq) => (
              <details key={faq.question} className="group py-4">
                <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 group-open:text-indigo-700">
                  {faq.question}
                </summary>
                <p className="mt-2 text-sm leading-6 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">Related Tools</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {relatedTools.map((relatedTool) => (
              <Link
                key={relatedTool.id}
                href={`/tools/${relatedTool.id}`}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
              >
                <p className="text-2xl" aria-hidden>{relatedTool.icon}</p>
                <p className="mt-2 font-semibold text-slate-900">{relatedTool.name}</p>
                <p className="mt-1 text-sm text-slate-600">{relatedTool.description}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">About this tool</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">{seoParagraph(tool)}</p>
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            Looking for alternatives? Explore more in{' '}
            <Link href={`/categories/${tool.categoryId}`} className="font-semibold text-indigo-600 hover:text-indigo-700">
              {tool.category}
            </Link>{' '}
            or browse the complete{' '}
            <Link href="/tools" className="font-semibold text-indigo-600 hover:text-indigo-700">
              tools directory
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
