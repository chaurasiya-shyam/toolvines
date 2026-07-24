'use client';

import Link from 'next/link';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { getToolLink } from '@/lib/site-url';
import { ToolIcon } from '@/components/ui/ToolIcon';
import type { ToolTag } from '@/lib/catalog/types';

interface ToolCardProps {
  id: string;
  name: string;
  description: string;
  icon?: React.ReactNode;
  categoryId?: string;
  category: string;
  featured?: boolean;
  available?: boolean;
  beta?: boolean;
  tags?: ToolTag[];
  href?: string;
  rating?: number;
  reviews?: number;
}

const categoryConfig: Record<string, {
  glowClass: string;
  badge: string;
  accentBorder: string;
  arrowColor: string;
  dotColor: string;
}> = {
  'pdf-tools': {
    glowClass: 'cat-glow-pdf',
    badge: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900/50',
    accentBorder: 'group-hover:border-t-red-500',
    arrowColor: 'text-red-500 dark:text-red-400',
    dotColor: 'text-red-500',
  },
  'image-tools': {
    glowClass: 'cat-glow-image',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/50',
    accentBorder: 'group-hover:border-t-emerald-500',
    arrowColor: 'text-emerald-500 dark:text-emerald-400',
    dotColor: 'text-emerald-500',
  },
  'ai-tools': {
    glowClass: 'cat-glow-ai',
    badge: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/30 dark:text-violet-400 dark:border-violet-900/50',
    accentBorder: 'group-hover:border-t-violet-500',
    arrowColor: 'text-violet-500 dark:text-violet-400',
    dotColor: 'text-violet-500',
  },
  calculators: {
    glowClass: 'cat-glow-calc',
    badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-450 dark:border-amber-900/50',
    accentBorder: 'group-hover:border-t-amber-500',
    arrowColor: 'text-amber-500 dark:text-amber-400',
    dotColor: 'text-amber-500',
  },
  'developer-tools': {
    glowClass: 'cat-glow-dev',
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/30 dark:text-cyan-400 dark:border-cyan-900/50',
    accentBorder: 'group-hover:border-t-cyan-500',
    arrowColor: 'text-cyan-500 dark:text-cyan-400',
    dotColor: 'text-cyan-500',
  },
  'document-tools': {
    glowClass: 'cat-glow-doc',
    badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-900/50',
    accentBorder: 'group-hover:border-t-blue-500',
    arrowColor: 'text-blue-500 dark:text-blue-400',
    dotColor: 'text-blue-500',
  },
  'design-studio': {
    glowClass: 'cat-glow-design',
    badge: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/30 dark:text-pink-400 dark:border-pink-900/50',
    accentBorder: 'group-hover:border-t-pink-500',
    arrowColor: 'text-pink-500 dark:text-pink-400',
    dotColor: 'text-pink-500',
  },
  'finance-calculators': {
    glowClass: 'cat-glow-finance',
    badge: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-900/50',
    accentBorder: 'group-hover:border-t-green-600',
    arrowColor: 'text-green-600 dark:text-green-400',
    dotColor: 'text-green-600',
  },
  'land-measurement-tools': {
    glowClass: 'cat-glow-land',
    badge: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-950/30 dark:text-yellow-400 dark:border-yellow-900/50',
    accentBorder: 'group-hover:border-t-yellow-700',
    arrowColor: 'text-yellow-700 dark:text-yellow-400',
    dotColor: 'text-yellow-700',
  },
  'marketing-tools': {
    glowClass: 'cat-glow-marketing',
    badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/30 dark:text-fuchsia-400 dark:border-fuchsia-900/50',
    accentBorder: 'group-hover:border-t-fuchsia-600',
    arrowColor: 'text-fuchsia-600 dark:text-fuchsia-400',
    dotColor: 'text-fuchsia-600',
  },
  'social-media-tools': {
    glowClass: 'cat-glow-social',
    badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-900/50',
    accentBorder: 'group-hover:border-t-blue-600',
    arrowColor: 'text-blue-600 dark:text-blue-400',
    dotColor: 'text-blue-600',
  },
  'space-astronomy-tools': {
    glowClass: 'cat-glow-space',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-400 dark:border-indigo-900/50',
    accentBorder: 'group-hover:border-t-indigo-700',
    arrowColor: 'text-indigo-700 dark:text-indigo-400',
    dotColor: 'text-indigo-700',
  },
  'earth-simulation-tools': {
    glowClass: 'cat-glow-earth',
    badge: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/30 dark:text-teal-400 dark:border-teal-900/50',
    accentBorder: 'group-hover:border-t-teal-600',
    arrowColor: 'text-teal-600 dark:text-teal-400',
    dotColor: 'text-teal-600',
  },
  utilities: {
    glowClass: 'cat-glow-utils',
    badge: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700',
    accentBorder: 'group-hover:border-t-slate-500',
    arrowColor: 'text-slate-500 dark:text-slate-400',
    dotColor: 'text-slate-500',
  },
  explainers: {
    glowClass: 'cat-glow-explain',
    badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-900/50',
    accentBorder: 'group-hover:border-t-orange-600',
    arrowColor: 'text-orange-600 dark:text-orange-400',
    dotColor: 'text-orange-600',
  },
  'annotation-tools': {
    glowClass: 'cat-glow-annot',
    badge: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-900/50',
    accentBorder: 'group-hover:border-t-purple-500',
    arrowColor: 'text-purple-500 dark:text-purple-400',
    dotColor: 'text-purple-500',
  },
  'video-tools': {
    glowClass: 'cat-glow-video',
    badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-900/50',
    accentBorder: 'group-hover:border-t-orange-500',
    arrowColor: 'text-orange-500 dark:text-orange-400',
    dotColor: 'text-orange-500',
  },
};

const defaultConfig = {
  glowClass: 'cat-glow-default',
  badge: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-400 dark:border-indigo-900/50',
  accentBorder: 'group-hover:border-t-indigo-500',
  arrowColor: 'text-indigo-500 dark:text-indigo-400',
  dotColor: 'text-indigo-500',
};

const focusConfig: Record<string, string> = {
  'pdf-tools': 'focus-visible:ring-red-500',
  'image-tools': 'focus-visible:ring-emerald-500',
  'ai-tools': 'focus-visible:ring-violet-500',
  calculators: 'focus-visible:ring-amber-500',
  'developer-tools': 'focus-visible:ring-cyan-500',
  'document-tools': 'focus-visible:ring-blue-500',
  'design-studio': 'focus-visible:ring-pink-500',
  'finance-calculators': 'focus-visible:ring-green-600',
  'land-measurement-tools': 'focus-visible:ring-yellow-700',
  'marketing-tools': 'focus-visible:ring-fuchsia-600',
  'social-media-tools': 'focus-visible:ring-blue-600',
  'space-astronomy-tools': 'focus-visible:ring-indigo-700',
  'earth-simulation-tools': 'focus-visible:ring-teal-600',
  utilities: 'focus-visible:ring-slate-500',
  explainers: 'focus-visible:ring-orange-600',
  'annotation-tools': 'focus-visible:ring-purple-500',
  'video-tools': 'focus-visible:ring-orange-500',
};

const TAG_CONFIG: Record<ToolTag, { label: string; className: string }> = {
  ai: { label: 'AI', className: 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs' },
  popular: { label: '🔥 Hot', className: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs' },
  new: { label: '✦ New', className: 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs' },
  pro: { label: '👑 Pro', className: 'bg-gradient-to-r from-slate-800 to-slate-700 text-white shadow-xs' },
  beta: { label: 'Beta', className: 'bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400' },
};

export function ToolCard({ id, name, description, icon, categoryId, category, featured = false, available = true, beta = false, tags, href, rating, reviews }: ToolCardProps) {
  const config = categoryConfig[categoryId ?? ''] ?? defaultConfig;

  const primaryTag = ['ai', 'popular', 'new', 'pro', 'beta'].find(t => tags?.includes(t as ToolTag)) as ToolTag | undefined;

  const cardClassName = [
    'group relative flex flex-col justify-between h-full overflow-hidden rounded-2xl border p-4',
    'backdrop-blur-md bg-white/80 dark:bg-slate-900/70',
    'transition-all duration-300 ease-out min-h-[152px]',
    featured
      ? 'border-indigo-300/90 dark:border-indigo-800/60 shadow-[0_8px_25px_-8px_rgba(99,102,241,0.25)]'
      : 'border-slate-200/90 dark:border-slate-800/80 shadow-xs hover:shadow-md',
    available
      ? `cursor-pointer ${config.glowClass}`
      : 'cursor-not-allowed opacity-75',
  ].join(' ');

  const content = (
    <article className={cardClassName} aria-label={`${name} — ${category} tool`}>
      {/* Full-Card Area Vibrant Ambient Gradient Glow Surface */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/12 via-purple-500/8 to-cyan-500/12 dark:from-indigo-500/22 dark:via-purple-500/16 dark:to-cyan-500/22 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      
      {/* Top-Right Glowing Radial Ambient Light Spotlight */}
      <div className="pointer-events-none absolute -right-10 -top-10 h-38 w-38 rounded-full bg-gradient-to-br from-indigo-500/25 via-purple-500/25 to-cyan-400/25 blur-2xl transition-all duration-500 group-hover:scale-135 group-hover:opacity-100 opacity-50" />

      {/* Top Sweeping Animated Gradient Line on Hover */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-cyan-400 to-violet-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      {/* Top row: Unique ToolIcon + Badges & Arrow */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 shrink-0">
            <ToolIcon toolId={id} categoryId={categoryId} size="md" />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {primaryTag && (
              <span className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-wide uppercase flex items-center gap-1 ${TAG_CONFIG[primaryTag].className}`}>
                {primaryTag === 'ai' && <Sparkles className="h-2.5 w-2.5 shrink-0" />}
                {TAG_CONFIG[primaryTag].label}
              </span>
            )}
            {!primaryTag && featured && (
              <span className="rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-2 py-0.5 text-[9px] font-extrabold text-white shadow-xs">
                ⭐ Featured
              </span>
            )}
            {!primaryTag && beta && (
              <span className="rounded-full bg-indigo-100 dark:bg-indigo-950/50 px-2 py-0.5 text-[9px] font-extrabold text-indigo-700 dark:text-indigo-400">
                Beta
              </span>
            )}
            {!available && (
              <span className="rounded-full bg-amber-100 dark:bg-amber-950/50 px-2 py-0.5 text-[9px] font-extrabold text-amber-700 dark:text-amber-400">
                Soon
              </span>
            )}
            <ArrowUpRight className={`h-4 w-4 transition-all duration-300 shrink-0 ${
              available
                ? `${config.arrowColor} opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5`
                : 'text-slate-400 opacity-40'
            }`} />
          </div>
        </div>

        {/* Title & Description */}
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug transition-colors duration-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
            {name}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600 dark:text-slate-400 font-medium">
            {description}
          </p>
        </div>
      </div>

      {/* Footer row: Category tag + 🔒 Local + ⚡ Free badges */}
      <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/60 shrink-0 select-none">
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide inline-flex items-center gap-1.5 truncate ${config.badge}`}>
          <span className={`text-[8px] leading-none ${config.dotColor}`}>●</span>
          {category}
        </span>

        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:text-indigo-300">
            🔒 Local
          </span>
          <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400">
            ⚡ Free
          </span>
        </div>
      </div>
    </article>
  );

  if (!available) {
    return (
      <div className="h-full">
        {content}
      </div>
    );
  }

  const targetHref = href || getToolLink(id);
  const ringClass = focusConfig[categoryId ?? ''] ?? 'focus-visible:ring-indigo-500';
  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      className="h-full"
    >
      <Link
        href={targetHref}
        className={`cursor-pointer rounded-2xl block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${ringClass}`}
      >
        {content}
      </Link>
    </motion.div>
  );
}
