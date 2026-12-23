'use client';

import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  radius: number;
  color: string;
  alpha: number;
  pulseSpeed: number;
  pulseOffset: number;
}

interface ConstellationNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  glow: number;
}

interface Satellite {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  orbitRadius: number;
  orbitSpeed: number;
  centerX: number;
  centerY: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  intensity: number;
  speed: number;
}

export function AINetworkBg({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const isReducedMotionRef = useRef<boolean>(false);
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let running = false;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Reduced motion check
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    isReducedMotionRef.current = mediaQuery.matches;
    const motionHandler = (e: MediaQueryListEvent) => {
      isReducedMotionRef.current = e.matches;
    };
    mediaQuery.addEventListener('change', motionHandler);

    // Detect dark mode
    let isDark = document.documentElement.classList.contains('dark');
    const observer = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains('dark');
      redrawRef.current();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    handleResize();
    const onResize = () => {
      handleResize();
      redrawRef.current();
    };
    window.addEventListener('resize', onResize);

    // Initialize cosmic dust & stars
    const particleCount = Math.min(Math.floor((width * height) / 12000), 80);
    const particles: Particle[] = [];
    const colors = ['#6366f1', '#3b82f6', '#8b5cf6', '#06b6d4', '#ec4899'];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        baseRadius: Math.random() * 1.5 + 0.5,
        radius: Math.random() * 1.5 + 0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: Math.random() * 0.5 + 0.2,
        pulseSpeed: Math.random() * 0.02 + 0.005,
        pulseOffset: Math.random() * Math.PI * 2,
      });
    }

    // Constellation nodes (connected network)
    const nodeCount = Math.min(Math.floor(width / 60), 24);
    const nodes: ConstellationNode[] = [];
    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 2 + 1.5,
        glow: Math.random() * 8 + 4,
      });
    }

    // Celestial Satellites
    const satellites: Satellite[] = [
      {
        x: width * 0.2,
        y: height * 0.3,
        vx: 0.15,
        vy: 0.1,
        size: 4,
        angle: 0.2,
        orbitRadius: 180,
        orbitSpeed: 0.0006,
        centerX: width * 0.25,
        centerY: height * 0.3,
      },
      {
        x: width * 0.8,
        y: height * 0.65,
        vx: -0.12,
        vy: 0.08,
        size: 3.5,
        angle: -0.4,
        orbitRadius: 220,
        orbitSpeed: 0.0005,
        centerX: width * 0.75,
        centerY: height * 0.6,
      },
    ];

    let time = 0;

    const render = () => {
      time += 1;
      ctx.clearRect(0, 0, width, height);

      const globalAlpha = isDark ? 0.5 : 0.32;
      ctx.globalAlpha = globalAlpha;

      // 1. Process and render shockwaves
      const activeShockwaves: Shockwave[] = [];
      for (const sw of shockwavesRef.current) {
        sw.radius += sw.speed;
        sw.intensity = Math.max(0, 1 - sw.radius / sw.maxRadius);

        if (sw.radius < sw.maxRadius && sw.intensity > 0.01) {
          activeShockwaves.push(sw);

          // Draw expanding gravitational shock ring
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.strokeStyle = isDark
            ? `rgba(139, 92, 246, ${sw.intensity * 0.45})`
            : `rgba(99, 102, 241, ${sw.intensity * 0.35})`;
          ctx.lineWidth = 2 * sw.intensity + 0.5;
          ctx.stroke();

          // Second ambient outer ring
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, Math.max(0, sw.radius - 12), 0, Math.PI * 2);
          ctx.strokeStyle = isDark
            ? `rgba(6, 182, 212, ${sw.intensity * 0.25})`
            : `rgba(6, 182, 212, ${sw.intensity * 0.2})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      shockwavesRef.current = activeShockwaves;

      // 2. Draw Constellation Network (Lines & Nodes)
      const maxDist = 140;
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];

        if (!isReducedMotionRef.current) {
          node.x += node.vx;
          node.y += node.vy;

          if (node.x < 0 || node.x > width) node.vx *= -1;
          if (node.y < 0 || node.y > height) node.vy *= -1;
        }

        // Shockwave displacement for nodes
        for (const sw of activeShockwaves) {
          const dx = node.x - sw.x;
          const dy = node.y - sw.y;
          const dist = Math.hypot(dx, dy);
          if (Math.abs(dist - sw.radius) < 35 && dist > 0.1) {
            const force = (1 - Math.abs(dist - sw.radius) / 35) * sw.intensity * 4;
            node.x += (dx / dist) * force;
            node.y += (dy / dist) * force;
          }
        }

        // Draw connections
        for (let j = i + 1; j < nodes.length; j++) {
          const other = nodes[j];
          const dx = node.x - other.x;
          const dy = node.y - other.y;
          const dist = Math.hypot(dx, dy);

          if (dist < maxDist) {
            const lineAlpha = (1 - dist / maxDist) * (isDark ? 0.25 : 0.18);
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(other.x, other.y);
            ctx.strokeStyle = isDark
              ? `rgba(99, 102, 241, ${lineAlpha})`
              : `rgba(79, 70, 229, ${lineAlpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        // Draw Node dot
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? '#818cf8' : '#6366f1';
        ctx.shadowColor = isDark ? '#a78bfa' : '#818cf8';
        ctx.shadowBlur = node.glow;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // 3. Draw Cosmic Dust / Star particles
      for (const p of particles) {
        if (!isReducedMotionRef.current) {
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;
        }

        const pulse = Math.sin(time * p.pulseSpeed + p.pulseOffset);
        const currentAlpha = Math.max(0.1, p.alpha + pulse * 0.15);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.baseRadius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = globalAlpha * currentAlpha;
        ctx.fill();
      }

      // 4. Draw Orbiting Celestial Satellites
      for (const sat of satellites) {
        if (!isReducedMotionRef.current) {
          sat.angle += sat.orbitSpeed;
          sat.x = sat.centerX + Math.cos(sat.angle) * sat.orbitRadius;
          sat.y = sat.centerY + Math.sin(sat.angle) * (sat.orbitRadius * 0.45);
        }

        ctx.save();
        ctx.translate(sat.x, sat.y);
        ctx.rotate(sat.angle + Math.PI / 4);

        // Satellite body
        ctx.fillStyle = isDark ? '#cbd5e1' : '#475569';
        ctx.fillRect(-sat.size / 2, -sat.size / 2, sat.size, sat.size);

        // Solar panels (wings)
        ctx.fillStyle = isDark ? '#38bdf8' : '#0284c7';
        ctx.fillRect(-sat.size * 2, -sat.size * 0.4, sat.size * 1.3, sat.size * 0.8);
        ctx.fillRect(sat.size * 0.7, -sat.size * 0.4, sat.size * 1.3, sat.size * 0.8);

        // Center beacon glow
        ctx.beginPath();
        ctx.arc(0, 0, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = '#10b981';
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 4;
        ctx.fill();

        ctx.restore();
      }

      ctx.globalAlpha = 1.0;
      // Draw one still picture. Only a click ripple needs more frames, so an idle page uses no processor time.
      running = activeShockwaves.length > 0;
      if (running) animationFrameId = requestAnimationFrame(render);
    };

    const redraw = () => {
      if (running) return;
      running = true;
      animationFrameId = requestAnimationFrame(render);
    };
    redrawRef.current = redraw;
    redraw();

    return () => {
      window.removeEventListener('resize', onResize);
      mediaQuery.removeEventListener('change', motionHandler);
      observer.disconnect();
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // Click handler to trigger cosmic gravitational shockwaves
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isReducedMotionRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    shockwavesRef.current.push({
      x,
      y,
      radius: 0,
      maxRadius: Math.max(rect.width, rect.height) * 0.45,
      intensity: 1.0,
      speed: 12,
    });
    redrawRef.current();
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      className={`pointer-events-auto absolute inset-0 z-0 h-full w-full ${className}`}
      aria-hidden="true"
    />
  );
}
