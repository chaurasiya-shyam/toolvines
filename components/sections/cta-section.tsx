import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function CTASection() {
  return (
    <section className="py-20 bg-linear-to-r from-indigo-600 to-teal-600">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">Ready to Boost Your Productivity?</h2>
        <p className="text-lg text-indigo-100 mb-8 max-w-2xl mx-auto">
          Start using ToolVines today. No credit card required, completely free.
        </p>
        <Link
          href="/tools"
          className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-indigo-600 font-semibold py-3 px-8 rounded-lg transition-colors"
        >
          Get Started Now
          <ArrowRight className="w-5 h-5" />
        </Link>
      </div>
    </section>
  );
}
