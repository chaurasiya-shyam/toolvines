import {
  ScanText,
  FileCode2,
  Maximize2,
  Combine,
  Scissors,
  FileOutput,
  FileImage,
  ImagePlus,
  QrCode,
  Scaling,
  FileArchive,
  RefreshCw,
  Briefcase,
  FileText,
  Eraser,
  Type,
  GitCompare,
  Code2,
  CheckCircle2,
  KeyRound,
  Binary,
  Calendar,
  Activity,
  Heart,
  Globe,
  Timer,
  Wrench,
  Image as ImageIcon,
  Calculator,
  Terminal,
  FileEdit,
  Sparkles,
  CreditCard,
  Landmark,
  PiggyBank,
  Wallet,
  Banknote,
  CalendarCheck,
  ShieldCheck,
  Award,
  HandCoins,
  Receipt,
  Wallet2,
  BarChart3,
  Ruler,
  MapPin,
  Grid3x3,
  HardHat,
  Satellite,
  Stars,
  SunMoon,
  MapPinned,
  Flame,
  PencilRuler,
  Thermometer,
  ArrowLeftRight,
  Lock,
  Fingerprint,
  Minimize2,
  Search,
  Layers,
  Diff,
  FileType,
  FileCode,
  Link,
  Hash,
  Shield,
  Key,
  LockKeyhole,
  Signature,
  AlarmClock,
  CalendarRange,
  UserRound,
  Table2,
  Presentation,
  PackageOpen,
  Crop,
  Pipette,
  Wand2,
  Stamp,
  FlipHorizontal2,
  SlidersHorizontal,
  NotebookPen,
  BookOpen,
  AlignLeft,
  SpellCheck,
  Bot,
  ImagePlay,
  MessageSquareDot,
  BrainCircuit,
  Languages,
  Percent,
  TrendingUp,
} from 'lucide-react';

interface ToolIconProps {
  toolId: string;
  categoryId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  label?: string;
}

interface IconDef {
  icon: typeof ScanText;
  gradient: string;
  border: string;
  color: string;
}

const TOOL_ICONS: Record<string, IconDef> = {
  // ── Image Tools ──
  'image-to-text': {
    icon: ScanText,
    gradient: 'from-violet-500 via-indigo-500 to-purple-600',
    border: 'border-violet-400/30',
    color: 'text-white',
  },
  'svg-to-png': {
    icon: FileCode2,
    gradient: 'from-teal-500 via-emerald-500 to-cyan-600',
    border: 'border-teal-400/30',
    color: 'text-white',
  },
  'image-upscaler': {
    icon: Maximize2,
    gradient: 'from-cyan-500 via-sky-500 to-blue-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'image-resizer': {
    icon: Scaling,
    gradient: 'from-emerald-500 via-teal-500 to-sky-600',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'image-compressor': {
    icon: FileArchive,
    gradient: 'from-emerald-500 via-lime-500 to-teal-600',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'universal-image-converter': {
    icon: RefreshCw,
    gradient: 'from-teal-500 via-cyan-500 to-emerald-600',
    border: 'border-teal-400/30',
    color: 'text-white',
  },
  'image-cropper': {
    icon: Crop,
    gradient: 'from-emerald-500 via-green-500 to-teal-600',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'image-color-picker': {
    icon: Pipette,
    gradient: 'from-pink-500 via-rose-500 to-amber-500',
    border: 'border-pink-400/30',
    color: 'text-white',
  },
  'background-remover': {
    icon: Wand2,
    gradient: 'from-purple-500 via-violet-500 to-pink-600',
    border: 'border-purple-400/30',
    color: 'text-white',
  },
  'watermark-adder': {
    icon: Stamp,
    gradient: 'from-blue-500 via-cyan-500 to-teal-600',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'image-to-base64': {
    icon: Binary,
    gradient: 'from-sky-500 via-blue-500 to-cyan-600',
    border: 'border-sky-400/30',
    color: 'text-white',
  },
  'image-flip-rotate': {
    icon: FlipHorizontal2,
    gradient: 'from-teal-500 via-emerald-500 to-cyan-600',
    border: 'border-teal-400/30',
    color: 'text-white',
  },
  'photo-filter': {
    icon: SlidersHorizontal,
    gradient: 'from-indigo-500 via-purple-500 to-pink-600',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },

  // ── PDF Tools ──
  'pdf-merger': {
    icon: Combine,
    gradient: 'from-red-500 via-rose-500 to-red-600',
    border: 'border-red-400/30',
    color: 'text-white',
  },
  'pdf-splitter': {
    icon: Scissors,
    gradient: 'from-rose-500 via-red-500 to-orange-600',
    border: 'border-rose-400/30',
    color: 'text-white',
  },
  'pdf-page-extractor': {
    icon: FileOutput,
    gradient: 'from-red-500 via-pink-500 to-rose-600',
    border: 'border-red-400/30',
    color: 'text-white',
  },
  'pdf-to-images': {
    icon: FileImage,
    gradient: 'from-red-500 via-amber-500 to-emerald-600',
    border: 'border-red-400/30',
    color: 'text-white',
  },
  'image-to-pdf': {
    icon: ImagePlus,
    gradient: 'from-emerald-500 via-teal-500 to-red-600',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'pdf-viewer': {
    icon: BookOpen,
    gradient: 'from-red-500 via-rose-500 to-indigo-600',
    border: 'border-red-400/30',
    color: 'text-white',
  },
  'pdf-to-word': {
    icon: FileText,
    gradient: 'from-blue-500 via-indigo-500 to-rose-600',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'pdf-to-excel': {
    icon: Table2,
    gradient: 'from-emerald-600 via-teal-500 to-red-600',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'pdf-to-powerpoint': {
    icon: Presentation,
    gradient: 'from-orange-500 via-red-500 to-amber-600',
    border: 'border-orange-400/30',
    color: 'text-white',
  },
  'pdf-compressor': {
    icon: PackageOpen,
    gradient: 'from-red-500 via-rose-500 to-amber-600',
    border: 'border-red-400/30',
    color: 'text-white',
  },
  'pdf-password-protector': {
    icon: ShieldCheck,
    gradient: 'from-red-600 via-rose-600 to-slate-700',
    border: 'border-red-400/30',
    color: 'text-white',
  },

  // ── Document Tools ──
  'word-counter-pro': {
    icon: FileText,
    gradient: 'from-blue-500 via-indigo-500 to-sky-600',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'doc-text-cleaner': {
    icon: Eraser,
    gradient: 'from-blue-500 via-cyan-500 to-indigo-600',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'case-converter': {
    icon: Type,
    gradient: 'from-blue-500 via-sky-500 to-cyan-600',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'text-diff-checker': {
    icon: GitCompare,
    gradient: 'from-indigo-500 via-blue-500 to-purple-600',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'markdown-editor': {
    icon: NotebookPen,
    gradient: 'from-blue-600 via-indigo-600 to-slate-700',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'text-summarizer': {
    icon: BookOpen,
    gradient: 'from-indigo-500 via-violet-500 to-blue-600',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'lorem-ipsum-gen': {
    icon: AlignLeft,
    gradient: 'from-sky-500 via-blue-500 to-indigo-600',
    border: 'border-sky-400/30',
    color: 'text-white',
  },
  'spelling-checker': {
    icon: SpellCheck,
    gradient: 'from-emerald-500 via-teal-500 to-blue-600',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },

  // ── AI Tools ──
  'ai-writer': {
    icon: Bot,
    gradient: 'from-purple-500 via-violet-500 to-indigo-600',
    border: 'border-purple-400/30',
    color: 'text-white',
  },
  'ai-image-gen': {
    icon: ImagePlay,
    gradient: 'from-fuchsia-500 via-purple-500 to-indigo-600',
    border: 'border-fuchsia-400/30',
    color: 'text-white',
  },
  'ai-chat': {
    icon: MessageSquareDot,
    gradient: 'from-violet-500 via-indigo-500 to-cyan-600',
    border: 'border-violet-400/30',
    color: 'text-white',
  },
  'ai-code-assistant': {
    icon: BrainCircuit,
    gradient: 'from-indigo-500 via-purple-500 to-cyan-600',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'ai-translator': {
    icon: Languages,
    gradient: 'from-blue-500 via-violet-500 to-purple-600',
    border: 'border-blue-400/30',
    color: 'text-white',
  },

  // ── Finance Calculators ──
  'emi-calculator': {
    icon: CreditCard,
    gradient: 'from-green-600 via-emerald-500 to-green-700',
    border: 'border-green-400/30',
    color: 'text-white',
  },
  'loan-eligibility-calculator': {
    icon: Landmark,
    gradient: 'from-emerald-600 via-green-600 to-teal-700',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'sip-calculator': {
    icon: PiggyBank,
    gradient: 'from-green-500 via-emerald-500 to-teal-600',
    border: 'border-green-400/30',
    color: 'text-white',
  },
  'swp-calculator': {
    icon: Wallet,
    gradient: 'from-teal-600 via-emerald-600 to-green-700',
    border: 'border-teal-400/30',
    color: 'text-white',
  },
  'fd-calculator': {
    icon: Banknote,
    gradient: 'from-emerald-600 via-teal-600 to-cyan-700',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'rd-calculator': {
    icon: CalendarCheck,
    gradient: 'from-green-600 via-teal-500 to-emerald-700',
    border: 'border-green-400/30',
    color: 'text-white',
  },
  'ppf-calculator': {
    icon: ShieldCheck,
    gradient: 'from-emerald-600 via-green-600 to-lime-700',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'nps-calculator': {
    icon: Award,
    gradient: 'from-green-600 via-emerald-600 to-teal-700',
    border: 'border-green-400/30',
    color: 'text-white',
  },
  'gratuity-calculator': {
    icon: HandCoins,
    gradient: 'from-teal-600 via-green-600 to-emerald-700',
    border: 'border-teal-400/30',
    color: 'text-white',
  },
  'simple-interest-calc': {
    icon: Calculator,
    gradient: 'from-green-500 via-emerald-500 to-teal-600',
    border: 'border-green-400/30',
    color: 'text-white',
  },
  'compound-interest-calc': {
    icon: TrendingUp,
    gradient: 'from-emerald-600 via-green-500 to-teal-700',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'gst-calculator': {
    icon: Receipt,
    gradient: 'from-green-600 via-emerald-600 to-teal-700',
    border: 'border-green-400/30',
    color: 'text-white',
  },
  'salary-calculator': {
    icon: Wallet2,
    gradient: 'from-emerald-600 via-teal-600 to-green-700',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'profit-loss-calculator': {
    icon: BarChart3,
    gradient: 'from-green-600 via-emerald-500 to-lime-700',
    border: 'border-green-400/30',
    color: 'text-white',
  },

  // ── Land & Property ──
  'land-unit-converter': {
    icon: Ruler,
    gradient: 'from-yellow-700 via-amber-600 to-yellow-800',
    border: 'border-yellow-400/30',
    color: 'text-white',
  },
  'bigha-state-converter': {
    icon: MapPin,
    gradient: 'from-amber-600 via-yellow-600 to-orange-700',
    border: 'border-amber-400/30',
    color: 'text-white',
  },
  'land-area-calculator': {
    icon: Grid3x3,
    gradient: 'from-yellow-600 via-amber-700 to-yellow-800',
    border: 'border-yellow-400/30',
    color: 'text-white',
  },
  'construction-cost-calculator': {
    icon: HardHat,
    gradient: 'from-amber-700 via-orange-600 to-yellow-800',
    border: 'border-amber-400/30',
    color: 'text-white',
  },

  // ── Space & Astronomy ──
  'satellite-tracker': {
    icon: Satellite,
    gradient: 'from-indigo-700 via-violet-600 to-indigo-800',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'birthday-universe-explorer': {
    icon: Stars,
    gradient: 'from-indigo-600 via-purple-600 to-violet-800',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },

  // ── Earth & Simulation ──
  'earth-day-night-simulator': {
    icon: SunMoon,
    gradient: 'from-teal-600 via-cyan-500 to-teal-700',
    border: 'border-teal-400/30',
    color: 'text-white',
  },
  'antipode-finder': {
    icon: MapPinned,
    gradient: 'from-cyan-600 via-teal-600 to-sky-700',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'volcanic-eruption-simulator': {
    icon: Flame,
    gradient: 'from-orange-600 via-red-600 to-amber-700',
    border: 'border-orange-400/30',
    color: 'text-white',
  },

  'annotate-image': {
    icon: PencilRuler,
    gradient: 'from-emerald-500 via-green-500 to-teal-600',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'annotation-viewer': {
    icon: PencilRuler,
    gradient: 'from-purple-600 via-fuchsia-500 to-violet-700',
    border: 'border-purple-400/30',
    color: 'text-white',
  },

  // ── Developer Tools ──
  'json-formatter': {
    icon: Code2,
    gradient: 'from-cyan-500 via-blue-500 to-indigo-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'json-validator': {
    icon: CheckCircle2,
    gradient: 'from-cyan-500 via-teal-500 to-emerald-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'json-minifier': {
    icon: Minimize2,
    gradient: 'from-cyan-600 via-sky-500 to-blue-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'json-viewer': {
    icon: Search,
    gradient: 'from-cyan-500 via-indigo-500 to-blue-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'json-compare': {
    icon: Diff,
    gradient: 'from-cyan-600 via-blue-500 to-indigo-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'json-merge': {
    icon: Layers,
    gradient: 'from-sky-500 via-cyan-500 to-indigo-600',
    border: 'border-sky-400/30',
    color: 'text-white',
  },
  'json-to-typescript': {
    icon: FileType,
    gradient: 'from-blue-600 via-indigo-600 to-cyan-600',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'json-to-yaml': {
    icon: FileCode,
    gradient: 'from-cyan-600 via-teal-600 to-blue-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'jwt-decoder': {
    icon: KeyRound,
    gradient: 'from-cyan-500 via-indigo-500 to-violet-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'base64-encoder-decoder': {
    icon: Binary,
    gradient: 'from-sky-500 via-blue-500 to-cyan-600',
    border: 'border-sky-400/30',
    color: 'text-white',
  },
  'url-encoder': {
    icon: Link,
    gradient: 'from-cyan-500 via-teal-500 to-sky-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'hash-generator': {
    icon: Hash,
    gradient: 'from-indigo-500 via-cyan-500 to-blue-600',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'sha256-generator': {
    icon: Shield,
    gradient: 'from-cyan-600 via-blue-600 to-indigo-700',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'md5-generator': {
    icon: Key,
    gradient: 'from-sky-600 via-indigo-500 to-blue-600',
    border: 'border-sky-400/30',
    color: 'text-white',
  },
  'uuid-generator': {
    icon: Fingerprint,
    gradient: 'from-indigo-500 via-violet-500 to-cyan-600',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'password-generator': {
    icon: Lock,
    gradient: 'from-cyan-600 via-teal-500 to-emerald-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'aes-encryption-decryption': {
    icon: LockKeyhole,
    gradient: 'from-blue-600 via-indigo-600 to-purple-600',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'hmac-generator': {
    icon: Signature,
    gradient: 'from-indigo-600 via-cyan-500 to-blue-600',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },

  // ── General Utilities ──
  'temperature-converter': {
    icon: Thermometer,
    gradient: 'from-amber-500 via-orange-500 to-red-600',
    border: 'border-amber-400/30',
    color: 'text-white',
  },
  'world-clock': {
    icon: Globe,
    gradient: 'from-sky-500 via-blue-500 to-indigo-600',
    border: 'border-sky-400/30',
    color: 'text-white',
  },
  'days-countdown-timer': {
    icon: Timer,
    gradient: 'from-orange-500 via-red-500 to-amber-600',
    border: 'border-orange-400/30',
    color: 'text-white',
  },
  'unix-timestamp-converter': {
    icon: AlarmClock,
    gradient: 'from-indigo-500 via-slate-600 to-cyan-600',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'business-days-calculator': {
    icon: CalendarRange,
    gradient: 'from-amber-500 via-indigo-500 to-blue-600',
    border: 'border-amber-400/30',
    color: 'text-white',
  },
  'unit-converter': {
    icon: ArrowLeftRight,
    gradient: 'from-slate-600 via-slate-500 to-indigo-600',
    border: 'border-slate-400/30',
    color: 'text-white',
  },

  // ── Calculators ──
  'percentage-calculator': {
    icon: Percent,
    gradient: 'from-amber-500 via-orange-500 to-yellow-600',
    border: 'border-amber-400/30',
    color: 'text-white',
  },
  'age-calculator': {
    icon: Calendar,
    gradient: 'from-amber-500 via-orange-500 to-yellow-600',
    border: 'border-amber-400/30',
    color: 'text-white',
  },
  'bmi-calculator': {
    icon: Activity,
    gradient: 'from-amber-500 via-emerald-500 to-teal-600',
    border: 'border-amber-400/30',
    color: 'text-white',
  },
  'pregnancy-due-date-calculator': {
    icon: Heart,
    gradient: 'from-rose-500 via-pink-500 to-amber-500',
    border: 'border-rose-400/30',
    color: 'text-white',
  },

  // ── Design Studio ──
  'biodata-maker': {
    icon: UserRound,
    gradient: 'from-pink-500 via-rose-500 to-red-600',
    border: 'border-pink-400/30',
    color: 'text-white',
  },
  'resume-builder': {
    icon: Briefcase,
    gradient: 'from-pink-500 via-purple-500 to-indigo-600',
    border: 'border-pink-400/30',
    color: 'text-white',
  },
  'qr-code-generator': {
    icon: QrCode,
    gradient: 'from-indigo-500 via-purple-500 to-violet-600',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
};

const CATEGORY_FALLBACKS: Record<string, IconDef> = {
  'pdf-tools': {
    icon: Combine,
    gradient: 'from-red-500 via-rose-500 to-red-600',
    border: 'border-red-400/30',
    color: 'text-white',
  },
  'image-tools': {
    icon: ImageIcon,
    gradient: 'from-emerald-500 via-teal-500 to-emerald-600',
    border: 'border-emerald-400/30',
    color: 'text-white',
  },
  'ai-tools': {
    icon: Sparkles,
    gradient: 'from-purple-500 via-violet-500 to-indigo-600',
    border: 'border-purple-400/30',
    color: 'text-white',
  },
  calculators: {
    icon: Calculator,
    gradient: 'from-amber-500 via-yellow-500 to-orange-500',
    border: 'border-amber-400/30',
    color: 'text-white',
  },
  'developer-tools': {
    icon: Terminal,
    gradient: 'from-cyan-500 via-sky-500 to-blue-600',
    border: 'border-cyan-400/30',
    color: 'text-white',
  },
  'document-tools': {
    icon: FileEdit,
    gradient: 'from-blue-500 via-indigo-500 to-blue-600',
    border: 'border-blue-400/30',
    color: 'text-white',
  },
  'finance-calculators': {
    icon: CreditCard,
    gradient: 'from-green-600 via-emerald-500 to-green-700',
    border: 'border-green-400/30',
    color: 'text-white',
  },
  'land-measurement-tools': {
    icon: Ruler,
    gradient: 'from-yellow-700 via-amber-600 to-yellow-800',
    border: 'border-yellow-400/30',
    color: 'text-white',
  },
  'space-astronomy-tools': {
    icon: Satellite,
    gradient: 'from-indigo-700 via-violet-600 to-indigo-800',
    border: 'border-indigo-400/30',
    color: 'text-white',
  },
  'earth-simulation-tools': {
    icon: Globe,
    gradient: 'from-teal-600 via-cyan-500 to-teal-700',
    border: 'border-teal-400/30',
    color: 'text-white',
  },
};

const DEFAULT_DEF: IconDef = {
  icon: Wrench,
  gradient: 'from-indigo-500 via-violet-500 to-indigo-600',
  border: 'border-indigo-400/30',
  color: 'text-white',
};

const SIZE_MAP = {
  xs: { container: 'h-6 w-6 rounded-md border text-xs', icon: 'h-3 w-3' },
  sm: { container: 'h-8 w-8 rounded-lg border text-xs', icon: 'h-4 w-4' },
  md: { container: 'h-10 w-10 rounded-lg border text-sm', icon: 'h-5 w-5' },
  lg: { container: 'h-11 w-11 rounded-xl border text-base', icon: 'h-5.5 w-5.5' },
  xl: { container: 'h-14 w-14 rounded-xl border text-lg', icon: 'h-7 w-7' },
  '2xl': { container: 'h-16 w-16 rounded-2xl border text-xl', icon: 'h-8 w-8' },
};

/*
 * 2026 rebrand: icons sit on a quiet tile and only the glyph carries the category hue.
 * The hue comes from the first colour of the old gradient, so every icon keeps its identity.
 * Class names are written out in full so Tailwind generates them.
 */
const GLYPH_TONE: Record<string, string> = {
  indigo: 'text-indigo-700 dark:text-indigo-300',
  cyan: 'text-cyan-700 dark:text-cyan-300',
  emerald: 'text-emerald-700 dark:text-emerald-300',
  blue: 'text-blue-700 dark:text-blue-300',
  green: 'text-green-700 dark:text-green-300',
  amber: 'text-amber-700 dark:text-amber-300',
  teal: 'text-teal-700 dark:text-teal-300',
  sky: 'text-sky-700 dark:text-sky-300',
  red: 'text-red-700 dark:text-red-300',
  purple: 'text-purple-700 dark:text-purple-300',
  yellow: 'text-yellow-700 dark:text-yellow-300',
  pink: 'text-pink-700 dark:text-pink-300',
  orange: 'text-orange-700 dark:text-orange-300',
  violet: 'text-violet-700 dark:text-violet-300',
  rose: 'text-rose-700 dark:text-rose-300',
  slate: 'text-slate-700 dark:text-slate-300',
  fuchsia: 'text-fuchsia-700 dark:text-fuchsia-300',
};

function glyphTone(gradient: string): string {
  const hue = /from-([a-z]+)-/.exec(gradient)?.[1] ?? 'indigo';
  return GLYPH_TONE[hue] ?? GLYPH_TONE.indigo;
}

export function ToolIcon({ toolId, categoryId, size = 'md', className = '', label }: ToolIconProps) {
  const def = TOOL_ICONS[toolId] ?? (categoryId ? CATEGORY_FALLBACKS[categoryId] : undefined) ?? DEFAULT_DEF;
  const Icon = def.icon;
  const sz = SIZE_MAP[size];

  return (
    <div
      role="img"
      aria-label={label ?? `${toolId} tool icon`}
      className={`inline-flex shrink-0 items-center justify-center border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60 ${glyphTone(def.gradient)} ${sz.container} ${className}`}
    >
      <Icon className={sz.icon} />
    </div>
  );
}
