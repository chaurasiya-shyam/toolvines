'use client';

import React, { useState } from 'react';

interface TeamAvatarProps {
  src: string;
  alt: string;
  avatarType: 'neelam' | 'shyam' | 'vishnu';
  sizeClass?: string; // e.g. "h-28 w-28" or "h-24 w-24"
}

export function TeamAvatar({ src, alt, avatarType, sizeClass = "h-28 w-28" }: TeamAvatarProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className={`relative ${sizeClass} rounded-full mx-auto shadow-md border border-slate-100 bg-slate-100 overflow-hidden`}>
      {!hasError && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover absolute inset-0 z-10 animate-fade-in duration-200"
          onError={() => setHasError(true)}
        />
      )}

      {/* SVG Fallbacks */}
      {avatarType === 'neelam' && (
        <svg viewBox="0 0 100 100" className="h-full w-full bg-white absolute inset-0">
          <circle cx="50" cy="50" r="50" fill="#F472B6" />
          <circle cx="50" cy="45" r="18" fill="#FBCFE8" />
          <path d="M30 45 C30 25, 70 25, 70 45 C70 50, 75 52, 75 57 C72 57, 72 50, 70 48 C68 40, 32 40, 30 48 C28 50, 28 57, 25 57 C25 52, 30 50, 30 45" fill="#475569" />
          <path d="M20 90 C20 70, 80 70, 80 90 Z" fill="#4F46E5" />
          <path d="M42 70 L50 78 L58 70 Z" fill="#FBCFE8" />
        </svg>
      )}

      {avatarType === 'shyam' && (
        <svg viewBox="0 0 100 100" className="h-full w-full bg-white absolute inset-0">
          <circle cx="50" cy="50" r="50" fill="#60A5FA" />
          <circle cx="50" cy="45" r="18" fill="#FCD34D" />
          <path d="M32 38 C35 25, 65 25, 68 38 C70 30, 30 30, 32 38" fill="#1E293B" />
          <rect x="36" y="42" width="10" height="6" rx="2" fill="none" stroke="#1E293B" strokeWidth="2" />
          <rect x="54" y="42" width="10" height="6" rx="2" fill="none" stroke="#1E293B" strokeWidth="2" />
          <line x1="46" y1="45" x2="54" y2="45" stroke="#1E293B" strokeWidth="2" />
          <path d="M20 90 C20 70, 80 70, 80 90 Z" fill="#059669" />
          <path d="M46 70 L50 78 L54 70 Z" fill="#FCD34D" />
        </svg>
      )}

      {avatarType === 'vishnu' && (
        <svg viewBox="0 0 100 100" className="h-full w-full bg-white absolute inset-0">
          <circle cx="50" cy="50" r="50" fill="#34D399" />
          <circle cx="50" cy="45" r="18" fill="#FEE2E2" />
          <path d="M30 40 C32 20, 68 20, 70 40 C65 25, 35 25, 30 40" fill="#78350F" />
          <path d="M20 90 C20 70, 80 70, 80 90 Z" fill="#D97706" />
          <path d="M44 70 L50 78 L56 70 Z" fill="#FEE2E2" />
        </svg>
      )}
    </div>
  );
}
