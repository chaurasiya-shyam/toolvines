import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';

export function HeroSection() {
  return (
    <section className="bg-linear-to-br from-indigo-50 via-white to-teal-50 py-20 md:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight text-balance">
            All Your Tools in One Place
          </h1>
          <p className="text-lg md:text-xl text-slate-600 mb-8 max-w-2xl mx-auto text-balance">
            Free, fast, and secure online tools for productivity. No sign-up required.
          </p>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto mb-12">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search for tools..."
                className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-lg text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-lg"
              />
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Link
              href="/tools"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors inline-flex items-center gap-2 justify-center"
            >
              Explore All Tools
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              href="/categories"
              className="bg-white hover:bg-slate-50 text-slate-900 font-semibold py-3 px-8 rounded-lg border border-slate-200 transition-colors inline-flex items-center gap-2 justify-center"
            >
              Browse Categories
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <p className="text-2xl md:text-3xl font-bold text-indigo-600">50+</p>
              <p className="text-sm text-slate-600">Tools Available</p>
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-bold text-teal-600">10M+</p>
              <p className="text-sm text-slate-600">Monthly tool runs</p>
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-bold text-indigo-600">4.8★</p>
              <p className="text-sm text-slate-600">Average Rating</p>
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-bold text-teal-600">24/7</p>
              <p className="text-sm text-slate-600">Always Available</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
