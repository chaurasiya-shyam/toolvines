import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { AINetworkBg } from '@/components/ui/ai-network-bg';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-linear-to-br from-indigo-50/50 via-white to-teal-50/50 py-20 md:py-32">
      <AINetworkBg />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
              <input
                type="text"
                placeholder="Search for tools..."
                className="tv-input h-14 bg-white pl-12 text-base shadow-lg"
              />
            </div>
          </div>

          {/* 3D Tactile CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12 select-none">
            <Link
              href="/tools"
              className="group inline-flex items-center justify-center gap-2 rounded-xl font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-white border-2 border-[#1e1b4b] dark:border-[#a78bfa] shadow-[4px_4px_0px_0px_#1e1b4b] dark:shadow-[4px_4px_0px_0px_#312e81,0_0_20px_rgba(139,92,246,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#1e1b4b] dark:hover:shadow-[6px_6px_0px_0px_#312e81,0_0_28px_rgba(139,92,246,0.65)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#1e1b4b] dark:active:shadow-[1px_1px_0px_0px_#312e81] transition-all duration-150 py-3.5 px-8 text-sm"
            >
              <span>Explore All Tools</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="/categories"
              className="inline-flex items-center justify-center gap-2 rounded-xl font-extrabold border-2 border-slate-700 dark:border-indigo-400 bg-gradient-to-b from-white/95 to-slate-100/80 dark:from-[#110c22]/95 dark:to-[#090615]/85 backdrop-blur-md text-slate-900 dark:text-white shadow-[4px_4px_0px_0px_#0f172a] dark:shadow-[4px_4px_0px_0px_#3730a3,0_0_20px_rgba(99,102,241,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-blue-600 dark:hover:border-indigo-300 hover:shadow-[6px_6px_0px_0px_#1e3a8a] dark:hover:shadow-[6px_6px_0px_0px_#3730a3,0_0_28px_rgba(99,102,241,0.6)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#0f172a] dark:active:shadow-[1px_1px_0px_0px_#3730a3] transition-all duration-150 py-3.5 px-8 text-sm"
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
              <p className="text-2xl md:text-3xl font-bold text-indigo-600">100%</p>
              <p className="text-sm text-slate-600">Secure &amp; Private</p>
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
