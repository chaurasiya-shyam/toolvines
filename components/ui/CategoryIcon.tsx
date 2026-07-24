'use client';

import {
  FileText,
  Image as ImageIcon,
  Sparkles,
  Calculator,
  Terminal,
  FileEdit,
  Palette,
  Crop,
  Video,
  Wrench,
  TrendingUp,
  Ruler,
  Megaphone,
  Share2,
  Telescope,
  Globe,
  BookOpen,
} from 'lucide-react';

interface CategoryIconProps {
  categoryId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  label?: string;
}

const ICON_CONFIG: Record<
  string,
  {
    icon: typeof FileText;
    gradient: string;
    shadow: string;
    border: string;
    color: string;
  }
> = {
  'pdf-tools': {
    icon: FileText,
    gradient: 'from-red-500 via-rose-500 to-red-600',
    shadow: 'shadow-red-500/25',
    border: 'border-red-400/30',
    color: 'text-white',
  },
  'image-tools': {
    icon: ImageIcon,
    gradient: 'from-emerald-500 via-teal-500 to-emerald-600',
    shadow: 'shadow-emerald-500/25',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'ai-tools': {
    icon: Sparkles,
    gradient: 'from-purple-500 via-violet-500 to-indigo-600',
    shadow: 'shadow-purple-500/25',
    border: 'border-purple-400/30',
    color: 'text-white',
  },
  calculators: {
    icon: Calculator,
    gradient: 'from-amber-500 via-yellow-500 to-orange-500',
    shadow: 'shadow-amber-500/25',
    border: 'border-amber-400/30',
    color: 'text-white',
  },
  'developer-tools': {
    icon: Terminal,
    gradient: 'from-cyan-500 via-sky-500 to-blue-600',
    shadow: 'shadow-cyan-500/25',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'document-tools': {
    icon: FileEdit,
    gradient: 'from-blue-500 via-indigo-500 to-blue-600',
    shadow: 'shadow-blue-500/25',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'design-studio': {
    icon: Palette,
    gradient: 'from-pink-500 via-rose-500 to-pink-600',
    shadow: 'shadow-pink-500/25',
    border: 'border-pink-400/30',
    color: 'text-white',
  },
  'annotation-tools': {
    icon: Crop,
    gradient: 'from-fuchsia-500 via-purple-500 to-violet-600',
    shadow: 'shadow-fuchsia-500/25',
    border: 'border-fuchsia-400/30',
    color: 'text-white',
  },
  'video-tools': {
    icon: Video,
    gradient: 'from-orange-500 via-amber-500 to-rose-500',
    shadow: 'shadow-orange-500/25',
    border: 'border-orange-400/30',
    color: 'text-white',
  },
  'finance-calculators': {
    icon: TrendingUp,
    gradient: 'from-green-600 via-emerald-500 to-green-700',
    shadow: 'shadow-green-500/25',
    border: 'border-green-400/30',
    color: 'text-white',
  },
  'land-measurement-tools': {
    icon: Ruler,
    gradient: 'from-yellow-700 via-amber-600 to-yellow-800',
    shadow: 'shadow-yellow-500/25',
    border: 'border-yellow-400/30',
    color: 'text-white',
  },
  'marketing-tools': {
    icon: Megaphone,
    gradient: 'from-fuchsia-600 via-purple-500 to-fuchsia-700',
    shadow: 'shadow-fuchsia-500/25',
    border: 'border-fuchsia-400/30',
    color: 'text-white',
  },
  'social-media-tools': {
    icon: Share2,
    gradient: 'from-blue-600 via-sky-500 to-blue-700',
    shadow: 'shadow-blue-500/25',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'space-astronomy-tools': {
    icon: Telescope,
    gradient: 'from-indigo-700 via-violet-600 to-indigo-800',
    shadow: 'shadow-indigo-500/25',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'earth-simulation-tools': {
    icon: Globe,
    gradient: 'from-teal-600 via-cyan-500 to-teal-700',
    shadow: 'shadow-teal-500/25',
    border: 'border-teal-400/30',
    color: 'text-white',
  },
  utilities: {
    icon: Wrench,
    gradient: 'from-slate-600 via-slate-500 to-slate-700',
    shadow: 'shadow-slate-500/25',
    border: 'border-slate-400/30',
    color: 'text-white',
  },
  explainers: {
    icon: BookOpen,
    gradient: 'from-orange-600 via-amber-500 to-orange-700',
    shadow: 'shadow-orange-500/25',
    border: 'border-orange-400/30',
    color: 'text-white',
  },
};

const defaultConfig = {
  icon: Wrench,
  gradient: 'from-indigo-500 via-violet-500 to-indigo-600',
  shadow: 'shadow-indigo-500/25',
  border: 'border-indigo-400/30',
  color: 'text-white',
};

const SIZE_MAP = {
  xs: { container: 'h-6 w-6 rounded-md border text-xs', icon: 'h-3 w-3' },
  sm: { container: 'h-7 w-7 rounded-lg border text-xs', icon: 'h-3.5 w-3.5' },
  md: { container: 'h-10 w-10 rounded-xl border text-sm', icon: 'h-5 w-5' },
  lg: { container: 'h-12 w-12 rounded-2xl border text-base', icon: 'h-6 w-6' },
  xl: { container: 'h-14 w-14 rounded-2xl border text-lg', icon: 'h-7 w-7' },
  '2xl': { container: 'h-16 w-16 rounded-3xl border text-xl', icon: 'h-8 w-8' },
};

export function CategoryIcon({ categoryId, size = 'md', className = '', label }: CategoryIconProps) {
  const cfg = ICON_CONFIG[categoryId] ?? defaultConfig;
  const Icon = cfg.icon;
  const sz = SIZE_MAP[size];

  return (
    <div
      role="img"
      aria-label={label ?? `${categoryId} category icon`}
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br shadow-md ${cfg.gradient} ${cfg.shadow} ${cfg.border} ${cfg.color} ${sz.container} ${className}`}
    >
      <Icon className={sz.icon} />
    </div>
  );
}

