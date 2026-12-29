import type { Tool } from '@/lib/catalog/types';

export const earthSimulationTools: Tool[] = [
  {
    id: 'earth-day-night-simulator',
    name: 'Day and Night World Map',
    description: 'See where it is day and night right now, with sunrise, sunset and hours of daylight for any place and any time of the year.',
    fullDescription:
      'A live world map of day and night. Tap a place to see its sunrise, sunset and hours of daylight, move the time to watch the shadow cross the Earth, or jump to a season to see why days get longer and shorter.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth & Geography Tools',
    family: 'utility',
    icon: '🌓',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Look at the map', text: 'The dark part is in night now. The yellow dot is where the Sun is straight overhead.' },
      { name: 'Pick a place', text: 'Search for a city or tap the map to see sunrise, sunset and hours of daylight.' },
      { name: 'Change the time', text: 'Drag the slider, press play, or jump to June or December to compare the seasons.' },
    ],
    faq: [
      { question: 'Why are days longer in summer?', answer: 'Earth is tilted by about 23.4 degrees. In June the northern half leans towards the Sun, so its days are longer. In December it is the other way round.' },
      { question: 'How exact are sunrise and sunset?', answer: 'Usually within a couple of minutes on flat ground. Hills, tall buildings and height above sea level change what you see.' },
    ],
    keywords: ['day and night world map', 'where is it night now', 'sunrise sunset by city', 'hours of daylight', 'day night map live', 'longest day of the year'],
  },
  {
    id: 'antipode-finder',
    name: 'Other Side of the World',
    description: 'Pick any place and see the point exactly opposite on Earth, on two globes side by side.',
    fullDescription:
      'If you could dig straight through the Earth, where would you come out? Pick a city or tap the globe to see the exact opposite point, its latitude and longitude, and the nearest big city to it.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth & Geography Tools',
    family: 'utility',
    icon: '🌏',
    featured: false,
    available: true,
    howToSteps: [
      { name: 'Pick where you start', text: 'Search for a city or tap the first globe.' },
      { name: 'Look at the second globe', text: 'It faces the exact opposite point and names the nearest big city to it.' },
    ],
    faq: [
      { question: 'What is the opposite point called?', answer: 'It is called an antipode. A straight line from you through the centre of the Earth comes out there.' },
      { question: 'Why is it nearly always in the sea?', answer: 'Water covers about 71% of the Earth, and most land lies opposite an ocean. The point opposite India is in the Pacific, west of South America.' },
    ],
    keywords: ['antipode map', 'other side of the world', 'opposite side of the earth', 'what is below me', 'dig through the earth map', 'antipode finder'],
  },
  {
    id: 'world-population-simulator',
    name: 'World Population Clock',
    description: 'Watch the number of people on Earth change live, and see how much the world has grown since the year you were born.',
    fullDescription:
      'A live estimate of how many people are alive, how many were born and died today, how the world has grown since your birth year, and the ten countries with the most people.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth & Geography Tools',
    family: 'utility',
    icon: '👥',
    featured: false,
    available: true,
    howToSteps: [
      { name: 'Watch the count', text: 'The large number is the estimate for this moment. Below it are the births and deaths since midnight.' },
      { name: 'Choose your birth year', text: 'See how many people there were then and how much the world has grown.' },
    ],
    faq: [
      { question: 'Is anyone really counting?', answer: 'No. The number is an estimate from the United Nations, moved forward using the average number of births and deaths.' },
      { question: 'When will the population stop growing?', answer: 'The United Nations expects it to reach about 10.3 billion in the 2080s and then fall slowly.' },
    ],
    keywords: ['world population now', 'world population clock', 'how many people on earth', 'population when i was born', 'most populated countries', 'births per day'],
  },
  {
    id: 'country-stats',
    name: 'Compare Countries',
    description: 'Compare two to four countries side by side: people, economy, prices, jobs, life span, internet use, area, money and languages.',
    fullDescription:
      'Put up to four countries next to each other and compare their population, economy, income per person, price rise, jobs, life span, reading, internet use and CO₂, with the year of every figure shown.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth & Geography Tools',
    family: 'utility',
    icon: '🌍',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Pick the countries', text: 'The page opens with India and the United States. Change either one from its list.' },
      { name: 'Add more', text: 'Add up to four countries and read across each row. The longer the bar, the higher the figure.' },
    ],
    faq: [
      { question: 'Where do the figures come from?', answer: 'From the World Bank, which collects them from each country. Fixed facts such as area, capital and languages are saved in this page.' },
      { question: 'Why are some figures a few years old?', answer: 'Countries publish at different times, and some things are counted only every few years. The year is shown next to each figure.' },
    ],
    keywords: ['compare countries', 'india vs usa', 'country comparison', 'gdp per person by country', 'population comparison', 'life expectancy by country'],
  },
];
