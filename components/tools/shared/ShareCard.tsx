'use client';

import React, { useState, useEffect } from 'react';
import { Link2, Mail, MessageSquare, Copy, Download } from 'lucide-react';
import { useToast } from '../../ui/use-toast';
import { trackShare } from '@/lib/analytics';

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

interface ShareCardProps {
  toolId: string;
  title: string;
  queryParams: Record<string, string | number | boolean | undefined>;
  ogParams: {
    title: string;
    val1?: string;
    num1?: string;
    val2?: string;
    num2?: string;
    val3?: string;
    num3?: string;
  };
}

export function ShareCard({ toolId, title, queryParams, ogParams }: ShareCardProps) {
  const { toast } = useToast();
  const [shareUrl, setShareUrl] = useState('');
  const [ogImageUrl, setOgImageUrl] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Construct the sharing URL with parameters
    const origin = window.location.origin;
    const searchParams = new URLSearchParams();
    Object.entries(queryParams).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        searchParams.set(key, String(val));
      }
    });
    
    const relativeUrl = `/tools/${toolId}?${searchParams.toString()}`;
    const fullUrl = `${origin}${relativeUrl}`;

    // Construct the OG API image URL
    const ogSearchParams = new URLSearchParams();
    Object.entries(ogParams).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        ogSearchParams.set(key, String(val));
      }
    });

    setTimeout(() => {
      setShareUrl(fullUrl);
      setOgImageUrl(`${origin}/api/og?${ogSearchParams.toString()}`);
    }, 0);
  }, [toolId, queryParams, ogParams]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      trackShare(toolId, 'clipboard');
      toast({
        title: 'Link Copied',
        description: 'Your custom calculation link has been copied to your clipboard.',
      });
    } catch {
      toast({
        title: 'Clipboard Error',
        description: 'Failed to copy link to clipboard.',
        variant: 'destructive',
      });
    }
  };

  const handleDownloadCard = async () => {
    try {
      toast({
        title: 'Preparing Download',
        description: 'Generating your results preview card image...',
      });
      const response = await fetch(ogImageUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${toolId}-results-preview.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch {
      toast({
        title: 'Download Error',
        description: 'Failed to download your results card image.',
        variant: 'destructive',
      });
    }
  };

  const shareText = encodeURIComponent(`Check out my calculation results on the ${title} from ToolVines!`);
  const encodedUrl = encodeURIComponent(shareUrl);

  const socials = [
    {
      name: 'Twitter / X',
      icon: <Twitter className="h-4 w-4" />,
      href: `https://twitter.com/intent/tweet?text=${shareText}&url=${encodedUrl}`,
      bgColor: 'bg-[#1DA1F2]/10 hover:bg-[#1DA1F2]/20 text-[#0B5E94] dark:text-[#1DA1F2]',
    },
    {
      name: 'WhatsApp',
      icon: <MessageSquare className="h-4 w-4" />,
      href: `https://api.whatsapp.com/send?text=${shareText}%20${encodedUrl}`,
      bgColor: 'bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#0F6B35] dark:text-[#25D366]',
    },
    /* {
      name: 'Facebook',
      icon: <Facebook className="h-4 w-4" />,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      bgColor: 'bg-[#1877F2]/10 hover:bg-[#1877F2]/20 text-[#1877F2]',
    }, */
    {
      name: 'Email',
      icon: <Mail className="h-4 w-4" />,
      href: `mailto:?subject=${encodeURIComponent(`Calculations on ToolVines - ${title}`)}&body=${shareText}%20${encodedUrl}`,
      bgColor: 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300',
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 mt-6 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
          Share Your Results
        </h3>
        <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">
          Share this calculation with friends or colleagues. The link will pre-load your values.
        </p>
      </div>

      {/* Copy link input */}
      <div className="flex gap-2">
        <div className="relative flex-grow">
          <input aria-label="Share link"
            type="text"
            readOnly
            value={shareUrl}
            className="w-full text-xs border border-slate-200 rounded-xl py-2.5 pl-3 pr-10 bg-slate-50/50 text-slate-600 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400"
          />
          <Link2 className="absolute right-3 top-3 h-4 w-4 text-slate-400" />
        </div>
        <button
          onClick={handleCopyLink}
          className="tv-btn-primary shrink-0"
        >
          <Copy className="h-3.5 w-3.5" />
          <span>Copy Link</span>
        </button>
      </div>

      {/* Social shares */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {socials.map((platform) => (
          <a
            key={platform.name}
            href={platform.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackShare(toolId, platform.name.toLowerCase().replace(/\s+/g, ''))}
            className={`flex items-center justify-center gap-2 rounded-xl py-2 text-center text-xs font-bold transition-all ${platform.bgColor}`}
          >
            {platform.icon}
            <span>{platform.name}</span>
          </a>
        ))}
      </div>

      {/* Card preview */}
      {ogImageUrl && (
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Social Preview Card
            </span>
            <button
              onClick={handleDownloadCard}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[10px] font-bold text-indigo-650 hover:bg-indigo-100 hover:text-indigo-700 transition dark:bg-indigo-950/40 dark:text-indigo-400 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
            >
              <Download className="h-3 w-3" />
              <span>Download Image</span>
            </button>
          </div>
          <div className="relative overflow-hidden rounded-xl border border-slate-100 bg-slate-50 aspect-[1.91/1] dark:border-slate-850 dark:bg-slate-950 group shadow-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ogImageUrl}
              alt="Social sharing preview"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.01]"
              loading="lazy"
            />
          </div>
        </div>
      )}
    </div>
  );
}
