import { getToolById } from '@/lib/catalog';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export interface ProgrammaticSeoPage {
  toolId: string;
  intent: string; // e.g., 'born-in-1990', '18-percent'
  title: string;
  description: string;
  workflowConfig: ToolAssistantSuggestion;
  breadcrumbLabel: string;
}

export const programmaticSeoPages: ProgrammaticSeoPage[] = [
  // GST Calculator intents
  {
    toolId: 'gst-calculator',
    intent: '18-percent',
    title: '18% GST Calculator Online - Calculate GST Easily',
    description: 'Quickly calculate 18% GST on any amount. Add or remove 18% GST with our online calculator.',
    breadcrumbLabel: '18% GST Calculator',
    workflowConfig: { rate: 18 } as any,
  },
  {
    toolId: 'gst-calculator',
    intent: '12-percent',
    title: '12% GST Calculator Online - Calculate GST Easily',
    description: 'Add or remove 12% GST for invoices dated before 22 September 2025, when the 12% slab ended.',
    breadcrumbLabel: '12% GST Calculator',
    workflowConfig: { rate: 12 } as any,
  },
  {
    toolId: 'gst-calculator',
    intent: '5-percent',
    title: '5% GST Calculator Online - Calculate GST Easily',
    description: 'Quickly calculate 5% GST on any amount. Add or remove 5% GST with our online calculator.',
    breadcrumbLabel: '5% GST Calculator',
    workflowConfig: { rate: 5 } as any,
  },
  {
    toolId: 'gst-calculator',
    intent: '28-percent',
    title: '28% GST Calculator Online - Calculate GST Easily',
    description: 'Add or remove 28% GST for invoices dated before 22 September 2025, when the 28% slab ended.',
    breadcrumbLabel: '28% GST Calculator',
    workflowConfig: { rate: 28 } as any,
  },
  // Image Resizer intents
  {
    toolId: 'image-resizer',
    intent: 'passport-photo',
    title: 'Passport Photo Resizer Online - 300x300 Pixels',
    description: 'Resize your photo to standard passport size (300x300 pixels) online for free. Adjust crop and compress easily.',
    breadcrumbLabel: 'Passport Photo Resizer',
    workflowConfig: { width: 300, height: 300 } as any,
  },
  {
    toolId: 'image-resizer',
    intent: 'instagram-post',
    title: 'Instagram Post Resizer Online - 1080x1080 Dimensions',
    description: 'Resize your images for Instagram posts (1:1 aspect ratio, 1080x1080 px) without quality loss.',
    breadcrumbLabel: 'Instagram Post Resizer',
    workflowConfig: { width: 1080, height: 1080 } as any,
  },
  // Age Calculator intents
  {
    toolId: 'age-calculator',
    intent: 'born-in-1990',
    title: 'Age Calculator for Born in 1990 - How Old Am I Today?',
    description: 'Find out exactly how old someone born in 1990 is today in years, months, weeks, and days.',
    breadcrumbLabel: 'Born in 1990 Age',
    workflowConfig: { birthDate: '1990-01-01' } as any,
  },
  {
    toolId: 'age-calculator',
    intent: 'born-in-2000',
    title: 'Age Calculator for Born in 2000 - How Old Am I Today?',
    description: 'Find out exactly how old someone born in 2000 is today in years, months, weeks, and days.',
    breadcrumbLabel: 'Born in 2000 Age',
    workflowConfig: { birthDate: '2000-01-01' } as any,
  },
  // Flood Simulator intents
  {
    toolId: 'flood-simulator',
    intent: 'mumbai',
    title: 'Mumbai Sea Level Rise & Flood Risk Map Simulator',
    description: 'Simulate sea level rise impacts on Mumbai. Visualize flooding risks and contour boundaries for coastal Mumbai.',
    breadcrumbLabel: 'Mumbai Flood Risk',
    workflowConfig: { selectedCity: 'mumbai', height: 2 } as any,
  },
  {
    toolId: 'flood-simulator',
    intent: 'new-york',
    title: 'New York Sea Level Rise & Flood Risk Map Simulator',
    description: 'Simulate sea level rise impacts on New York City. Visualize flooding risks and contour boundaries for Manhattan and coastal NYC.',
    breadcrumbLabel: 'NYC Flood Risk',
    workflowConfig: { selectedCity: 'new-york', height: 2 } as any,
  },
  {
    toolId: 'flood-simulator',
    intent: 'london',
    title: 'London Sea Level Rise & Flood Risk Map Simulator',
    description: 'Simulate sea level rise impacts on London along the River Thames. Observe potential flooding zones.',
    breadcrumbLabel: 'London Flood Risk',
    workflowConfig: { selectedCity: 'london', height: 3 } as any,
  },
  {
    toolId: 'flood-simulator',
    intent: 'tokyo',
    title: 'Tokyo Sea Level Rise & Flood Risk Map Simulator',
    description: 'Simulate sea level rise impacts on Tokyo Bay. Map flooded districts and elevation boundaries.',
    breadcrumbLabel: 'Tokyo Flood Risk',
    workflowConfig: { selectedCity: 'tokyo', height: 2 } as any,
  },
  // World Population Simulator intents
  {
    toolId: 'world-population-simulator',
    intent: 'india',
    title: 'India Population Growth Simulator & Projections',
    description: 'Track India\'s real-time population growth counter, demographics density, and future population projections.',
    breadcrumbLabel: 'India Population',
    workflowConfig: { selectedCountry: 'India' } as any,
  },
  {
    toolId: 'world-population-simulator',
    intent: 'china',
    title: 'China Population Growth Simulator & Projections',
    description: 'Track China\'s real-time population growth counter, demographics density, and future population projections.',
    breadcrumbLabel: 'China Population',
    workflowConfig: { selectedCountry: 'China' } as any,
  },
  {
    toolId: 'world-population-simulator',
    intent: 'united-states',
    title: 'United States Population Growth Simulator & Projections',
    description: 'Track US real-time population growth counter, demographics density, and future population projections.',
    breadcrumbLabel: 'US Population',
    workflowConfig: { selectedCountry: 'United States' } as any,
  },
  {
    toolId: 'world-population-simulator',
    intent: 'indonesia',
    title: 'Indonesia Population Growth Simulator & Projections',
    description: 'Track Indonesia\'s real-time population growth counter, demographics density, and future population projections.',
    breadcrumbLabel: 'Indonesia Population',
    workflowConfig: { selectedCountry: 'Indonesia' } as any,
  },
];

export function getProgrammaticPage(toolId: string, intent: string): ProgrammaticSeoPage | null {
  return programmaticSeoPages.find(p => p.toolId === toolId && p.intent === intent) || null;
}
