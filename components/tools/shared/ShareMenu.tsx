'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Share2, Link, MessageCircle, Mail, Check } from 'lucide-react';
import { trackToolEvent } from '@/lib/analytics/tool-events';

const Facebook = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const Twitter = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
  </svg>
);

const Linkedin = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

interface ShareMenuProps {
  toolId: string;
  shareUrl?: string;
  title?: string;
  className?: string;
}

export function ShareMenu({ toolId, shareUrl, title = 'Check this out on ToolVines!', className = '' }: ShareMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Fallback to current window location if shareUrl is not provided
  const activeUrl = shareUrl || (typeof window !== 'undefined' ? window.location.href : '');

  // Click outside to close menu
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      trackToolEvent('copy', { toolId, textLength: activeUrl.length });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const shareOptions = [
    {
      name: 'Copy Link',
      icon: copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Link className="w-4 h-4" />,
      onClick: handleCopy,
      activeColor: 'text-slate-200'
    },
    {
      name: 'WhatsApp',
      icon: <MessageCircle className="w-4 h-4" />,
      url: `https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' ' + activeUrl)}`,
      activeColor: 'text-emerald-400 hover:bg-emerald-500/10'
    },
    {
      name: 'X (Twitter)',
      icon: <Twitter className="w-4 h-4" />,
      url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(activeUrl)}&text=${encodeURIComponent(title)}`,
      activeColor: 'text-sky-400 hover:bg-sky-500/10'
    },
    /* {
      name: 'Facebook',
      icon: <Facebook className="w-4 h-4" />,
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(activeUrl)}`,
      activeColor: 'text-blue-500 hover:bg-blue-600/10'
    }, */
    {
      name: 'LinkedIn',
      icon: <Linkedin className="w-4 h-4" />,
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(activeUrl)}`,
      activeColor: 'text-indigo-400 hover:bg-indigo-500/10'
    },
    {
      name: 'Email',
      icon: <Mail className="w-4 h-4" />,
      url: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent('Check this out: ' + activeUrl)}`,
      activeColor: 'text-rose-400 hover:bg-rose-500/10'
    }
  ];

  const handleShareClick = (optionName: string) => {
    trackToolEvent('copy', { toolId, platform: optionName, textLength: activeUrl.length });
    setIsOpen(false);
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-4 py-2 border border-slate-700 bg-slate-900/60 hover:bg-slate-800 hover:border-slate-650 text-slate-200 text-xs font-semibold rounded-lg transition-all active:scale-[0.98]"
        aria-expanded={isOpen}
        aria-haspopup="true"
        type="button"
      >
        <Share2 className="w-4 h-4" />
        <span>Share</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-850 bg-slate-950 p-1.5 shadow-2xl backdrop-blur-md z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="py-1">
            {shareOptions.map((opt) => {
              if (opt.onClick) {
                return (
                  <button
                    key={opt.name}
                    onClick={() => {
                      opt.onClick?.();
                      handleShareClick(opt.name);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg text-slate-300 hover:text-white hover:bg-slate-900 transition-colors text-left`}
                    type="button"
                  >
                    <span className={opt.activeColor}>{opt.icon}</span>
                    <span>{opt.name}</span>
                  </button>
                );
              } else {
                return (
                  <a
                    key={opt.name}
                    href={opt.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleShareClick(opt.name)}
                    className="w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg text-slate-300 hover:text-white hover:bg-slate-900 transition-colors text-left"
                  >
                    <span className={opt.activeColor}>{opt.icon}</span>
                    <span>{opt.name}</span>
                  </a>
                );
              }
            })}
          </div>
        </div>
      )}
    </div>
  );
}
