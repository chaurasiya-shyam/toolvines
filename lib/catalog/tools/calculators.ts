import type { Tool } from '@/lib/catalog/types';

export const calculatorTools: Tool[] = [
  {
    id: 'age-calculator',
    name: 'Age Calculator',
    description: 'Calculate exact age in years, months, and days.',
    fullDescription:
      'Enter date of birth and optionally a target date to calculate precise age. Great for forms, schools, and personal records.',
    categoryId: 'calculators',
    category: 'Calculators',
    family: 'calculator',
    icon: '🎂',
    rating: 4.9,
    reviews: 990,
    featured: true,
    keywords: ['age calculator', 'dob calculator', 'date difference'],
  },
  {
    id: 'bmi-calculator',
    name: 'BMI Calculator',
    description: 'Compute body mass index from height and weight inputs.',
    fullDescription:
      'Use metric values for height and weight to quickly calculate BMI and see a clear category label.',
    categoryId: 'calculators',
    category: 'Calculators',
    family: 'calculator',
    icon: '⚖️',
    rating: 4.7,
    reviews: 344,
    keywords: ['bmi calculator', 'health calculator', 'body mass index'],
  },
];
