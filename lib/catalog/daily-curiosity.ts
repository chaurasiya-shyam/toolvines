import { getToolById } from '@/lib/catalog/helpers';
import type { Tool } from '@/lib/catalog/types';

export interface DailyCuriosityItem {
  id: string;
  question: string;
  fact: string;
  toolId: string;
  toolName: string;
  icon: string;
  badge: string;
  ctaText: string;
}

const curiosityFacts: Omit<DailyCuriosityItem, 'toolName'>[] = [
  {
    id: 'solar-scale',
    question: 'Could all solar system planets fit between the Earth and the Moon?',
    fact: 'Yes! With roughly 8,000 km of spare room, all seven other planets aligned side-by-side can fit within the average Earth-Moon orbital distance.',
    toolId: 'solar-system-explorer',
    icon: '🪐',
    badge: 'Space & Astronomy',
    ctaText: 'Explore Planetary Scale',
  },
  {
    id: 'compound-growth',
    question: 'How much can a modest monthly investment grow over 30 years?',
    fact: 'A recurring SIP of just ₹5,000 per month compounding at 12% annually grows to over ₹1.7 Crore in 30 years, with over 80% representing pure interest earnings.',
    toolId: 'compound-interest-calculator',
    icon: '📈',
    badge: 'Wealth & Finance',
    ctaText: 'Chart Wealth Milestones',
  },
  {
    id: 'lung-surface',
    question: 'Did you know your lungs have the surface area of a tennis court?',
    fact: 'The total surface area of all the tiny air sacs (alveoli) inside both human lungs is roughly 70 to 100 square meters—ample room for breathing and gas exchange.',
    toolId: 'human-body-explorer',
    icon: '👤',
    badge: 'Human Anatomy',
    ctaText: 'Explore Anatomy Layers',
  },
  {
    id: 'dino-epoch',
    question: 'For how long did dinosaurs actually dominate the Earth?',
    fact: 'Dinosaurs roamed the Earth for approximately 165 million years (throughout the Triassic, Jurassic, and Cretaceous periods) before the Chicxulub asteroid impact.',
    toolId: 'earth-history-timeline',
    icon: '⏳',
    badge: 'Earth History',
    ctaText: 'Open Geological Timeline',
  },
  {
    id: 'gps-atomic',
    question: 'How do GPS satellites pinpoint your location on Earth?',
    fact: 'GPS satellites carry high-precision atomic clocks. By measuring the nanosecond differences in signal transit times from four satellites, your phone calculates exact 3D coordinates.',
    toolId: 'how-gps-works',
    icon: '🛰️',
    badge: 'Technology Explainer',
    ctaText: 'Simulate Trilateration',
  },
  {
    id: 'subsea-cables',
    question: 'How does internet data travel across oceans so fast?',
    fact: 'Over 99% of international data is carried by subsea fiber optic cables. Light signals transit the Atlantic ocean in less than 60 milliseconds.',
    toolId: 'internet-route-simulator',
    icon: '🌐',
    badge: 'Geography & Networks',
    ctaText: 'Trace Data Paths',
  },
  {
    id: 'fractional-reserve',
    question: 'Where does new bank money come from?',
    fact: 'Under fractional reserve banking, commercial banks keep only 5-10% of your deposits in reserves and lend out the rest. This lending process creates new book money.',
    toolId: 'how-banks-create-money',
    icon: '🏦',
    badge: 'Economics Explainer',
    ctaText: 'Simulate Money Creation',
  },
  {
    id: 'antipode-scarcity',
    question: 'What is directly opposite your location on the other side of Earth?',
    fact: 'Only about 4% of Earth\'s land surface has antipodes that both fall on land. Most terrestrial points end up directly opposite ocean waters.',
    toolId: 'antipode-finder',
    icon: '🌍',
    badge: 'Geography',
    ctaText: 'Find Your Antipode',
  },
  {
    id: 'population-ticks',
    question: 'How fast is the global human population expanding?',
    fact: 'The global population increases by approximately 200,500 net individuals every day, representing the net birth-minus-death rate worldwide.',
    toolId: 'world-population-simulator',
    icon: '👥',
    badge: 'Demographics',
    ctaText: 'Check Population Map',
  },
  {
    id: 'day-night-tilt',
    question: 'Why do day and night shapes shift throughout the year?',
    fact: 'Because of Earth\'s 23.5-degree axial tilt, the day/night terminator line migrates north and south, causing polar day/night circles and seasonal shifts.',
    toolId: 'earth-day-night-simulator',
    icon: '☀️',
    badge: 'Earth Simulator',
    ctaText: 'Simulate Day/Night',
  }
];

export function getDailyCuriosity(dateInput?: Date): DailyCuriosityItem {
  const date = dateInput || new Date();
  // Deterministic selector based on day of month
  const day = date.getDate();
  const index = (day - 1) % curiosityFacts.length;
  
  const fact = curiosityFacts[index];
  const tool = getToolById(fact.toolId);

  return {
    ...fact,
    toolName: tool?.name || 'Interactive Tool',
  };
}
