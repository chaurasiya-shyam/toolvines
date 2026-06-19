import type { Tool } from '@/lib/catalog/types';

export const spaceAstronomyTools: Tool[] = [
  {
    id: 'satellite-tracker',
    name: 'Satellite Tracker & Orbit Visualizer',
    description: 'Track ISS, Starlink, Hubble, and thousands of other satellites in real-time. Calculate ground tracks, pass predictions, and visualize orbits.',
    fullDescription:
      'A highly visual, premium aerospace dashboard designed to track active earth satellites using real-time SGP4 propagation and local TLE calculations. Displays ground tracks, day/night terminators, 3D globes, multi-satellite collision alerts, pass schedules, and dynamic D3.js statistics.',
    categoryId: 'space-astronomy-tools',
    category: 'Space & Astronomy Tools',
    family: 'utility',
    icon: '🛰️',
    rating: 4.9,
    reviews: 120,
    featured: true,
    keywords: [
      'satellite tracker',
      'iss tracker',
      'starlink tracker',
      'satellite pass predictor',
      'orbit visualizer',
      'celestrak tle',
      'ground track',
      'orbit predictor',
      'space track'
    ],
  },
];
