'use client';

import dynamic from 'next/dynamic';
import React from 'react';

const DynamicSceneContent = dynamic(
  () => import('./SceneContent').then((mod) => mod.SceneContent),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[300px] w-full items-center justify-center animate-pulse">
        <div className="relative flex items-center justify-center">
          <div className="size-36 rounded-full bg-gradient-to-tr from-indigo-500/30 via-purple-500/30 to-cyan-500/30 blur-2xl animate-spin" style={{ animationDuration: '8s' }} />
          <div className="absolute size-24 rounded-full border border-indigo-500/40 bg-slate-900/40 backdrop-blur-md flex items-center justify-center">
            <div className="size-3 rounded-full bg-indigo-500 animate-ping" />
          </div>
        </div>
      </div>
    ),
  }
);

interface Hero3DCanvasProps {
  className?: string;
}

export function Hero3DCanvas({ className = '' }: Hero3DCanvasProps) {
  return (
    <div className={`relative w-full h-[320px] sm:h-[380px] lg:h-[420px] ${className}`}>
      <DynamicSceneContent />
    </div>
  );
}
