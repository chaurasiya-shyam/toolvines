'use client';

import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { Compass, ShieldAlert } from 'lucide-react';

interface Globe3DProps {
  children?: React.ReactNode;
  cameraPosition?: [number, number, number];
  autoRotate?: boolean;
  autoRotateSpeed?: number;
}

export default function Globe3D({ 
  children, 
  cameraPosition = [0, 0, 5], 
  autoRotate = false,
  autoRotateSpeed = 0.5
}: Globe3DProps) {
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [webGlAvailable, setWebGlAvailable] = useState<boolean>(true);

  useEffect(() => {
    setTimeout(() => {
      setIsMounted(true);
      
      // WebGL capability check
      try {
        const canvas = document.createElement('canvas');
        const hasGl = !!(
          window.WebGLRenderingContext && 
          (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
        );
        setWebGlAvailable(hasGl);
      } catch (e) {
        setWebGlAvailable(false);
      }
    }, 0);
  }, []);

  // Server side loading indicator
  if (!isMounted) {
    return (
      <div className="h-full w-full bg-slate-950 rounded-2xl flex flex-col items-center justify-center p-6 border border-slate-800 text-slate-400">
        <Compass className="h-8 w-8 text-indigo-500 animate-spin mb-2" />
        <span className="text-xs font-mono">Initializing 3D viewport...</span>
      </div>
    );
  }

  // WebGL unavailable fallback display
  if (!webGlAvailable) {
    return (
      <div className="h-full w-full bg-slate-950 rounded-2xl flex flex-col items-center justify-center p-8 border border-slate-800 text-center space-y-4">
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-full">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-white">WebGL Disabled or Unsupported</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
            Your browser does not support WebGL graphics rendering. Please enable hardware acceleration in browser settings or try another device.
          </p>
        </div>
        {/* Render a simple 2D placeholder shape representing earth */}
        <div className="relative h-28 w-28 rounded-full border border-slate-700 bg-slate-900 overflow-hidden flex items-center justify-center shadow-inner">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#1e1b4b_0%,#09090b_70%)]" />
          <div className="absolute w-20 h-20 rounded-full border border-indigo-500/25 animate-pulse" />
          <span className="text-[10px] text-slate-500 font-mono relative z-10">2D Mode Active</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-slate-950 rounded-2xl overflow-hidden relative border border-slate-800 shadow-inner">
      <Canvas camera={{ position: cameraPosition, fov: 45 }}>
        <ambientLight intensity={0.65} />
        <pointLight position={[10, 10, 10]} intensity={1.5} />
        <directionalLight position={[-5, -5, -5]} intensity={0.5} />
        
        {/* Cosmic Starfield */}
        <Stars radius={100} depth={50} count={2500} factor={4} saturation={0.5} fade speed={1} />
        
        {/* Nested custom 3D nodes (Earth, Satellites, Solar system) */}
        {children}
        
        <OrbitControls 
          enableZoom={true} 
          enablePan={true} 
          autoRotate={autoRotate} 
          autoRotateSpeed={autoRotateSpeed} 
        />
      </Canvas>
    </div>
  );
}
