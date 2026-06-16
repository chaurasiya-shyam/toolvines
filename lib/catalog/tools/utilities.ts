import type { Tool } from '@/lib/catalog/types';

export const developerTools: Tool[] = [
  {
    id: 'json-formatter',
    name: 'JSON Formatter',
    description: 'Format and validate JSON with readable indentation.',
    fullDescription:
      'Paste JSON, validate syntax, and output a clean, readable structure. Useful for API debugging and docs.',
    categoryId: 'developer-tools',
    category: 'Developer Tools',
    family: 'developer',
    icon: '🧩',
    rating: 4.8,
    reviews: 421,
    featured: true,
    keywords: ['json formatter', 'json validator', 'developer utility'],
  },
  {
    id: 'url-encoder',
    name: 'URL Encoder/Decoder',
    description: 'Encode and decode URL strings safely for web usage.',
    fullDescription:
      'Convert URLs to encoded format and decode them back instantly. Helpful for query strings and API testing.',
    categoryId: 'developer-tools',
    category: 'Developer Tools',
    family: 'developer',
    icon: '🔗',
    rating: 4.6,
    reviews: 218,
    keywords: ['url encode', 'url decode', 'query string tool'],
  },
];

export const utilityTools: Tool[] = [
  {
    id: 'temperature-converter',
    name: 'Temperature Converter',
    description: 'Convert temperature instantly across Celsius, Fahrenheit, Kelvin, Rankine, and Reaumur.',
    fullDescription:
      'Convert temperatures between Celsius, Fahrenheit, Kelvin, Rankine, and Reaumur with instant updates, unit swap, and copy-ready output.',
    categoryId: 'utilities',
    category: 'Utilities',
    family: 'utility',
    icon: '🌡️',
    rating: 4.8,
    reviews: 263,
    featured: true,
    keywords: ['temperature converter', 'celsius to fahrenheit', 'kelvin converter', 'rankine converter', 'reaumur converter'],
  },
];
