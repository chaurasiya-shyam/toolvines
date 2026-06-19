'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Cloud, Globe, ArrowRight, Layers, Database, Sparkles, Plus, Minus } from 'lucide-react';
import FlowAnimator from '@/components/tools/shared/FlowAnimator';
import type { FlowStep } from '@/components/tools/shared/FlowAnimator';

// Dynamic import for ReactFlow to bypass server rendering
import dynamic from 'next/dynamic';

const CloudFlowDiagram = dynamic(() => import('./CloudFlowDiagram'), {
  ssr: false,
  loading: () => (
    <div className="h-[280px] sm:h-[320px] w-full flex flex-col items-center justify-center bg-slate-950 rounded-xl border border-slate-800 text-slate-450 animate-pulse text-xs">
      <Cloud className="h-8 w-8 text-indigo-500 animate-bounce mb-2" />
      <span>Loading Infrastructure Topology...</span>
    </div>
  ),
});

export default function HowCloudComputingWorks() {
  const [isMounted, setIsMounted] = useState(false);
  const [serversCount, setServersCount] = useState<number>(2);

  useEffect(() => {
    setTimeout(() => {
      setIsMounted(true);
    }, 0);
  }, []);

  const addServer = () => {
    setServersCount((prev) => Math.min(5, prev + 1));
  };

  const removeServer = () => {
    setServersCount((prev) => Math.max(1, prev - 1));
  };

  const steps: FlowStep[] = [
    {
      title: 'CDN Cache Retrieval',
      description: 'Your browser attempts to download webpage assets. It checks Content Delivery Network (CDN) edge cache servers close to your location first. This caches media, HTML, and assets to bypass hitting main servers.',
      icon: <Globe className="h-5 w-5" />,
      visual: isMounted ? <CloudFlowDiagram activeStep={0} serversCount={serversCount} /> : <div className="h-full w-full bg-slate-950 rounded-xl" />,
    },
    {
      title: 'Traffic Load Balancing',
      description: 'If the data requires dynamic generation (cache miss), requests route to a Load Balancer (ALB). The load balancer balances and routes traffic equally among healthy application nodes to prevent individual servers from crashing.',
      icon: <Layers className="h-5 w-5" />,
      visual: isMounted ? <CloudFlowDiagram activeStep={1} serversCount={serversCount} /> : <div className="h-full w-full bg-slate-950 rounded-xl" />,
    },
    {
      title: 'Elastic Auto-Scaling',
      description: 'As request volume spikes, auto-scaling controllers detect CPU load limits and launch new virtual server instances automatically. Try adding or removing instances in the visual sandbox below!',
      icon: <Cloud className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center gap-3 w-full">
          {isMounted && <CloudFlowDiagram activeStep={2} serversCount={serversCount} />}
          
          <div className="flex items-center gap-4 bg-slate-900/90 border border-slate-800 p-3 rounded-2xl">
            <span className="text-[10px] font-mono text-slate-400">Scale Instances:</span>
            <div className="flex items-center gap-2">
              <button
                onClick={removeServer}
                disabled={serversCount === 1}
                className="p-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded text-white transition-all"
                title="Remove Instance"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="text-xs font-bold text-white font-mono w-4 text-center">{serversCount}</span>
              <button
                onClick={addServer}
                disabled={serversCount === 5}
                className="p-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded text-white transition-all"
                title="Add Instance"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Database & Asset Query',
      description: 'Active application nodes execute database queries on clustered SQL tables (RDS) to fetch user records and stream media uploads stored inside persistent static object buckets (S3).',
      icon: <Database className="h-5 w-5" />,
      visual: isMounted ? <CloudFlowDiagram activeStep={3} serversCount={serversCount} /> : <div className="h-full w-full bg-slate-950 rounded-xl" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          How Cloud Computing Works Explainer
        </h1>
        <p className="text-sm text-slate-650 dark:text-slate-405">
          Visualize cloud request mapping topology and interact with auto-scaling instances directly inside our network graph.
        </p>
      </div>

      <FlowAnimator toolId="how-cloud-computing-works" steps={steps} />

      {/* Semantic timeline list for crawl structures */}
      <div className="sr-only">
        <h2>Cloud Computing Architecture Summary</h2>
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
