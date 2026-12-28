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
    gradient: 'from-cyan-500 via-sky-500 to-teal-600',
    shadow: 'shadow-cyan-500/25',
    border: 'border-cyan-400/30',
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
    gradient: 'from-emerald-500 via-teal-500 to-emerald-600',
    shadow: 'shadow-emerald-500/25',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'developer-tools': {
    icon: Terminal,
    gradient: 'from-indigo-500 via-violet-500 to-indigo-600',
    shadow: 'shadow-indigo-500/25',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'document-tools': {
    icon: FileEdit,
    gradient: 'from-amber-500 via-orange-500 to-amber-600',
    shadow: 'shadow-amber-500/25',
    border: 'border-amber-400/30',
    color: 'text-white',
  },
  'annotation-tools': {
    icon: Crop,
    gradient: 'from-fuchsia-500 via-purple-500 to-violet-600',
    shadow: 'shadow-fuchsia-500/25',
    border: 'border-fuchsia-400/30',
    color: 'text-white',
  },
  'finance-calculators': {
    icon: TrendingUp,
    gradient: 'from-green-500 via-emerald-500 to-emerald-600',
    shadow: 'shadow-green-500/25',
    border: 'border-green-400/30',
    color: 'text-white',
  },
  'land-measurement-tools': {
    icon: Ruler,
    gradient: 'from-yellow-500 via-amber-500 to-yellow-600',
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
    gradient: 'from-indigo-500 via-purple-500 to-indigo-600',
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
    gradient: 'from-blue-500 via-sky-500 to-blue-600',
    shadow: 'shadow-blue-500/25',
    border: 'border-blue-400/30',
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
  xs: { container: 'h-6.5 w-6.5 rounded-md border text-xs', icon: 'h-3.5 w-3.5' },
  sm: { container: 'h-7.5 w-7.5 rounded-lg border text-xs', icon: 'h-4 w-4' },
  md: { container: 'h-10 w-10 rounded-lg border text-sm', icon: 'h-5 w-5' },
  lg: { container: 'h-12 w-12 rounded-xl border text-base', icon: 'h-6 w-6' },
  xl: { container: 'h-14 w-14 rounded-xl border text-lg', icon: 'h-7 w-7' },
  '2xl': { container: 'h-16 w-16 rounded-2xl border text-xl', icon: 'h-8 w-8' },
};

/* 2026 rebrand: quiet tile, the category hue lives only in the glyph. Full class names so Tailwind generates them. */
const GLYPH_TONE: Record<string, string> = {
  red: 'text-red-700 dark:text-red-300',
  cyan: 'text-cyan-700 dark:text-cyan-300',
  purple: 'text-purple-700 dark:text-purple-300',
  emerald: 'text-emerald-700 dark:text-emerald-300',
  indigo: 'text-indigo-700 dark:text-indigo-300',
  amber: 'text-amber-700 dark:text-amber-300',
  fuchsia: 'text-fuchsia-700 dark:text-fuchsia-300',
  green: 'text-green-700 dark:text-green-300',
  yellow: 'text-yellow-700 dark:text-yellow-300',
  blue: 'text-blue-700 dark:text-blue-300',
  teal: 'text-teal-700 dark:text-teal-300',
  orange: 'text-orange-700 dark:text-orange-300',
};

export function CategoryIcon({ categoryId, size = 'md', className = '', label }: CategoryIconProps) {
  const cfg = ICON_CONFIG[categoryId] ?? defaultConfig;
  const Icon = cfg.icon;
  const sz = SIZE_MAP[size];
  const hue = /from-([a-z]+)-/.exec(cfg.gradient)?.[1] ?? 'indigo';

  return (
    <div
      role="img"
      aria-label={label ?? `${categoryId} category icon`}
      className={`inline-flex shrink-0 items-center justify-center border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60 ${GLYPH_TONE[hue] ?? GLYPH_TONE.indigo} ${sz.container} ${className}`}
    >
      <Icon className={sz.icon} />
    </div>
  );
}
