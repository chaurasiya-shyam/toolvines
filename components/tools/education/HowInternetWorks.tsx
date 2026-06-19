'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Globe, Search, Server, Code, Monitor, Database, ArrowRight } from 'lucide-react';
import FlowAnimator from '@/components/tools/shared/FlowAnimator';
import type { FlowStep } from '@/components/tools/shared/FlowAnimator';

export default function HowInternetWorks() {
  const steps: FlowStep[] = [
    {
      title: 'Browser Address Entry',
      description: 'You enter a URL like "https://example.com" in your browser. The browser checks its local cache for a matching IP address. If none is found, it constructs a DNS lookup query to resolve the server destination.',
      icon: <Globe className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-6 w-full max-w-md">
          <div className="relative border-4 border-slate-700 bg-slate-950 rounded-2xl p-4 w-full aspect-[16/10] flex flex-col justify-between shadow-lg">
            {/* Browser chrome */}
            <div className="flex items-center gap-1.5 pb-2 border-b border-slate-800">
              <div className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              <div className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <div className="bg-slate-900 border border-slate-800 rounded-lg text-[10px] text-slate-400 px-3 py-1 flex-1 ml-4 font-mono select-none">
                https://example.com
              </div>
            </div>
            
            {/* Screen content */}
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 mb-2"
              >
                <Monitor className="h-8 w-8" />
              </motion.div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Local Cache Check</span>
              <span className="text-xs text-slate-350 mt-1 font-semibold">IP not found. Requesting DNS lookup...</span>
            </div>

            {/* Outgoing Packet representation */}
            <motion.div
              animate={{ x: [0, 100, 0], opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute right-4 bottom-4 px-2 py-1 bg-indigo-600 rounded text-[9px] font-mono text-white flex items-center gap-1"
            >
              <span>DNS Query</span>
              <ArrowRight className="h-3 w-3" />
            </motion.div>
          </div>
        </div>
      ),
    },
    {
      title: 'DNS Resolution',
      description: 'Your request routes to a Domain Name System (DNS) resolver. The resolver queries root, TLD, and authoritative name servers to translate the human-readable address into a numerical host IP address.',
      icon: <Search className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 w-full max-w-lg">
          {/* Client node */}
          <div className="flex flex-col items-center p-4 bg-slate-950 border border-slate-800 rounded-xl w-32 text-center relative">
            <Monitor className="h-6 w-6 text-slate-400 mb-2" />
            <span className="text-[10px] font-bold text-slate-450 uppercase">Client</span>
            
            {/* Outgoing line */}
            <div className="absolute top-1/2 left-full w-8 h-0.5 bg-dashed bg-slate-800 -translate-y-1/2 hidden sm:block" />
          </div>

          {/* DNS Resolver node */}
          <div className="flex flex-col items-center p-4 bg-slate-950 border-2 border-indigo-600 rounded-xl w-36 text-center shadow-lg relative">
            <Database className="h-8 w-8 text-indigo-400 mb-2" />
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">DNS Server</span>
            <div className="mt-2 bg-indigo-950/40 border border-indigo-900/30 rounded p-1 font-mono text-[9px] text-indigo-300 w-full">
              example.com → 93.184.216.34
            </div>

            {/* Pulsing signal halo */}
            <div className="absolute inset-0 border border-indigo-500 rounded-xl animate-ping opacity-25" />
          </div>
        </div>
      ),
    },
    {
      title: 'Web Server Request',
      description: 'Armed with the IP address, your browser establishes a TCP/IP connection with the server at 93.184.216.34. It transmits an HTTP request headers package containing variables like User-Agent, Accept, and Cache-Control.',
      icon: <Server className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-6 w-full max-w-md">
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl p-5 w-full shadow-sm relative">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-250 uppercase tracking-wider mb-3">Outgoing HTTP Request</h4>
            
            <div className="bg-slate-950 rounded-xl p-4 font-mono text-xs text-indigo-400 space-y-2 border border-slate-800">
              <div><span className="text-emerald-400">GET</span> /index.html HTTP/1.1</div>
              <div><span className="text-slate-500">Host:</span> example.com</div>
              <div><span className="text-slate-500">User-Agent:</span> ToolVinesBrowser/1.0</div>
              <div><span className="text-slate-500">Accept:</span> text/html,application/xhtml+xml</div>
              <div><span className="text-slate-500">Connection:</span> keep-alive</div>
            </div>

            {/* Glowing signal dots flowing */}
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center justify-center gap-1 bg-indigo-50 dark:bg-indigo-950/30 px-3 py-1.5 rounded-full border border-indigo-100 dark:border-indigo-900/20 text-[10px] text-indigo-600 font-bold">
              <Server className="h-3.5 w-3.5" />
              <span>Connecting to 93.184.216.34</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Server Response & Render',
      description: 'The host server processes the request, locates the files, and returns them along with an HTTP 200 OK header. The browser parses the HTML layout structure, links the styles and script assets, and renders the website.',
      icon: <Code className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-md">
          {/* Mock Rendered Browser page */}
          <div className="border-4 border-slate-700 bg-slate-950 rounded-2xl w-full aspect-[16/10] overflow-hidden flex flex-col shadow-xl">
            {/* Browser chrome */}
            <div className="flex items-center gap-1.5 p-2 bg-slate-900 border-b border-slate-800">
              <div className="h-2 w-2 rounded-full bg-rose-500" />
              <div className="h-2 w-2 rounded-full bg-amber-500" />
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <div className="bg-slate-950 border border-slate-800 rounded text-[9px] text-emerald-400 px-3 py-0.5 flex-1 ml-4 font-mono select-none">
                200 OK — Rendered Success
              </div>
            </div>

            {/* Rendered output page */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
              className="flex-1 bg-slate-50 dark:bg-slate-900 p-4 text-slate-800 dark:text-slate-100 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="h-4 w-28 bg-indigo-600 rounded-md" />
                <div className="h-2.5 w-full bg-slate-200 dark:bg-slate-850 rounded" />
                <div className="h-2.5 w-5/6 bg-slate-200 dark:bg-slate-850 rounded" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="h-10 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center justify-center text-indigo-500 text-xs font-bold">HTML5</div>
                <div className="h-10 bg-sky-500/10 border border-sky-500/20 rounded-lg flex items-center justify-center text-sky-500 text-xs font-bold">CSS3</div>
                <div className="h-10 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center justify-center text-amber-500 text-xs font-bold">JS ES6</div>
              </div>
            </motion.div>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          How Internet Works Explainer
        </h1>
        <p className="text-sm text-slate-650 dark:text-slate-405">
          Follow the step-by-step transaction lifecycle of a basic web page request from client browser to hosting database.
        </p>
      </div>

      <FlowAnimator toolId="how-internet-works" steps={steps} />

      {/* Semantic crawlable ordered list for SEO indexing */}
      <div className="sr-only">
        <h2>Internet Request Steps Summary</h2>
        <ol>
          {steps.map((s, idx) => (
            <li key={idx}>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
