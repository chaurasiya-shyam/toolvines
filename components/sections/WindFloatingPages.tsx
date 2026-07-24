'use client';

import { useEffect, useState } from 'react';

export function WindFloatingPages() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden select-none -z-10">
      <style jsx global>{`
        @keyframes tv-aurora-float-1 {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(30px, -40px) scale(1.1); }
        }
        @keyframes tv-aurora-float-2 {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(-40px, 30px) scale(1.15); }
        }
        .animate-aurora-1 { animation: tv-aurora-float-1 14s ease-in-out infinite; }
        .animate-aurora-2 { animation: tv-aurora-float-2 16s ease-in-out infinite 2s; }
      `}</style>

      {/* Interactive Mouse Spotlight Gradient */}
      <div
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500 opacity-60 dark:opacity-40"
        style={{
          background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, rgba(99, 102, 241, 0.08), transparent 80%)`,
        }}
      />

      {/* Top Left Indigo Ambient Aurora Blob */}
      <div className="animate-aurora-1 absolute -top-32 -left-20 h-[450px] w-[450px] rounded-full bg-indigo-500/15 blur-[100px] dark:bg-indigo-600/20" />

      {/* Top Right Violet Ambient Aurora Blob */}
      <div className="animate-aurora-2 absolute top-10 -right-24 h-[400px] w-[400px] rounded-full bg-purple-500/15 blur-[90px] dark:bg-purple-600/20" />

      {/* Middle Cyan Ambient Aurora Blob */}
      <div className="animate-aurora-1 absolute top-[40%] left-[10%] h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[110px] dark:bg-cyan-600/15" />

      {/* Lower Rose Ambient Aurora Blob */}
      <div className="animate-aurora-2 absolute top-[70%] right-[15%] h-[450px] w-[450px] rounded-full bg-rose-500/10 blur-[100px] dark:bg-rose-600/15" />

      {/* Subtle Architectural Dot Grid Pattern */}
      <div className="absolute inset-0 [background-image:radial-gradient(#94a3b8_1px,transparent_1px)] dark:[background-image:radial-gradient(#334155_1px,transparent_1px)] [background-size:32px_32px] opacity-20 dark:opacity-25" />
    </div>
  );
}
