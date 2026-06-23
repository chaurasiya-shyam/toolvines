// app/studio/page.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { 
  FileText, Sparkles, Award, Palette, Calendar, 
  ArrowRight, ShieldCheck, Zap, Lock
} from 'lucide-react';

const CATEGORIES = [
  {
    name: 'Documents',
    icon: FileText,
    color: 'from-blue-500/20 to-cyan-500/20 text-blue-400',
    tools: [
      { id: 'biodata-maker', name: 'Marriage Biodata Maker', desc: 'Create beautiful marriage biodatas in Hindi, English, and bilingual formats.', active: true },
      { id: 'resume-builder', name: 'Resume Builder', desc: 'Create ATS-friendly resumes and professional CVs.', active: true },
      { id: 'cover-letter', name: 'Cover Letter Builder', desc: 'Generate high-impact cover letters custom for job roles.', active: false },
      { id: 'portfolio', name: 'Portfolio Builder', desc: 'Build modern personal portfolio sites.', active: false }
    ]
  },
  {
    name: 'Business',
    icon: Award,
    color: 'from-emerald-500/20 to-teal-500/20 text-emerald-400',
    tools: [
      { id: 'business-card', name: 'Business Card Maker', desc: 'Design professional networking cards.', active: false },
      { id: 'invoice-maker', name: 'Invoice Maker', desc: 'Generate print-ready business invoices.', active: false },
      { id: 'quotation-maker', name: 'Quotation Maker', desc: 'Draft clean business quotation letters.', active: false }
    ]
  },
  {
    name: 'Marketing',
    icon: Palette,
    color: 'from-pink-500/20 to-rose-500/20 text-pink-400',
    tools: [
      { id: 'poster-maker', name: 'Poster Maker', desc: 'Create eye-catching marketing posters.', active: false },
      { id: 'banner-maker', name: 'Banner Maker', desc: 'Design digital banners for web pages.', active: false },
      { id: 'thumbnail-maker', name: 'Thumbnail Maker', desc: 'Generate high CTR video thumbnails.', active: false }
    ]
  },
  {
    name: 'Events',
    icon: Calendar,
    color: 'from-amber-500/20 to-orange-500/20 text-amber-400',
    tools: [
      { id: 'wedding-invitation', name: 'Wedding Invitation Maker', desc: 'Create beautiful digital wedding invitations.', active: false },
      { id: 'birthday-invitation', name: 'Birthday Invitation Maker', desc: 'Design kids birthday invite flyers.', active: false },
      { id: 'greeting-card', name: 'Greeting Card Maker', desc: 'Send personalized event greeting cards.', active: false }
    ]
  }
];

export default function StudioDashboard() {
  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans">
      
      {/* Background radial effects */}
      <div className="absolute top-0 left-0 right-0 h-[500px] bg-radial from-indigo-500/10 via-transparent to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 py-16 relative z-10 space-y-16">
        
        {/* Hero Area */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-950 text-indigo-400 border border-indigo-900 rounded-full text-xs font-black tracking-widest uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            ToolVines Studio
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-none bg-gradient-to-r from-white via-slate-200 to-indigo-400 bg-clip-text text-transparent">
            Design, Create, Export — Anything in Minutes
          </h1>
          <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto font-medium">
            Our unified, browser-sandbox editor lets you design high-resolution documents, business media, and graphics with zero watermarks.
          </p>
        </div>

        {/* Categories Grid */}
        <div className="space-y-12">
          {CATEGORIES.map(category => {
            const Icon = category.icon;
            return (
              <div key={category.name} className="space-y-6">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-xl bg-gradient-to-br ${category.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-black tracking-wider uppercase text-slate-200">
                    {category.name}
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {category.tools.map(tool => (
                    <div
                      key={tool.id}
                      className={`group relative flex flex-col justify-between p-6 rounded-3xl border transition bg-slate-950 ${
                        tool.active
                          ? 'border-slate-800 hover:border-indigo-500/40 hover:bg-slate-900/60 shadow-xs'
                          : 'border-slate-900 opacity-60'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-slate-100 group-hover:text-indigo-400 transition">
                            {tool.name}
                          </h3>
                          {tool.active ? (
                            <span className="text-[9px] font-bold text-indigo-400 bg-indigo-950/60 border border-indigo-900 px-2 py-0.5 rounded-full">
                              Active
                            </span>
                          ) : (
                            <span className="text-[9px] font-semibold text-slate-600 bg-slate-900 px-2 py-0.5 rounded-full">
                              Coming Soon
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {tool.desc}
                        </p>
                      </div>

                      {tool.active ? (
                        <Link
                          href={`/${tool.id}`}
                          className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 group-hover:text-indigo-300"
                        >
                          Launch Creator
                          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </Link>
                      ) : (
                        <div className="mt-6 text-xs font-bold text-slate-600">
                          Unavailable
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Local Processing Guarantees Badge */}
        <div className="rounded-3xl border border-slate-800 bg-slate-950 p-6 flex flex-col sm:flex-row items-center justify-between gap-6 max-w-4xl mx-auto shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-teal-950 text-teal-400 rounded-2xl border border-teal-900 shrink-0">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-200">Local Browser Sandbox Protection</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
                ToolVines Studio executes all drawing processes, text localizations, image overlays, and PDF packaging client-side. Your inputs, keys, and documents never contact external servers.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold shrink-0 text-slate-400 uppercase tracking-widest border-t sm:border-t-0 sm:border-l border-slate-850 pt-4 sm:pt-0 sm:pl-6">
            <div className="flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-teal-400" />
              100% Offline Valid
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
