import type { ToolPreset } from '@/lib/tool-types';

export type ToolFamily = 'image' | 'pdf' | 'document' | 'ai' | 'calculator' | 'utility' | 'developer' | 'video';

export type ToolTag = 'new' | 'popular' | 'ai' | 'pro' | 'beta';

export interface Tool {
  id: string;
  name: string;
  description: string;
  fullDescription: string;
  categoryId: string;
  secondaryCategoryIds?: string[];
  category: string;
  family: ToolFamily;
  icon: string;
  rating?: number;
  reviews?: number;
  featured?: boolean;
  available?: boolean;
  beta?: boolean;
  premium?: boolean;
  hidden?: boolean;
  experimental?: boolean;
  tags?: ToolTag[];
  faq?: FaqItem[];
  howToSteps?: ToolHowToStep[];
  keywords: string[];
  /** If set, this tool gets its own subdomain: e.g. 'bmi-calculator' → bmi-calculator.toolvines.com */
  subdomainSlug?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  description: string;
  /** If set, this category gets its own subdomain hub: e.g. 'calculators' → calculators.toolvines.com */
  subdomain?: string;
  /** Distinguish core utility categories vs educational explainers / fun-fact tools */
  isCore?: boolean;
  type?: 'core' | 'explainer' | 'fun-fact';
}

export interface HomeFeature {
  title: string;
  description: string;
  icon: 'zap' | 'shield' | 'gem' | 'smartphone' | 'sparkles' | 'support';
  tone: string;
}

export interface HomeStep {
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ToolHowToStep {
  name: string;
  text: string;
}

export type ToolAssistantUiConfig = {
  title: string;
  badgeText: string;
  description: string;
  placeholder: string;
  hints: string[];
  ctaLabel: string;
};

export type ToolSchemaConfig = {
  applicationCategory?: string;
  operatingSystem?: string;
  price?: string;
  priceCurrency?: string;
  faqCount?: number;
};

export interface ToolManifest {
  toolId: string;
  presets?: ToolPreset[];
  assistant?: ToolAssistantUiConfig | null;
  schema?: ToolSchemaConfig;
}
