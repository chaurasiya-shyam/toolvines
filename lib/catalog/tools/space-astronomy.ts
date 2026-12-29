import type { Tool } from '@/lib/catalog/types';

export const spaceAstronomyTools: Tool[] = [
  {
    id: 'satellite-tracker',
    name: 'Space Station Tracker',
    description: 'See where the International Space Station, Hubble and the Tiangong station are right now, and when they pass over your city.',
    fullDescription:
      'Follow the International Space Station, the Hubble telescope and the Chinese Tiangong station on a live world map. Pick your city to see when each one passes over, which way to look, and whether you can see it without a telescope.',
    categoryId: 'space-astronomy-tools',
    category: 'Space & Astronomy Tools',
    family: 'utility',
    icon: '🛰️',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Pick a spacecraft', text: 'Choose the Space Station, the Chinese station or Hubble. The red dot is where it is now and the dashed line is where it goes next.' },
      { name: 'Pick your city', text: 'The list shows the next times it passes over you in the coming three days.' },
      { name: 'Look for "you can see it"', text: 'Those passes happen when your sky is dark and the spacecraft is still in sunlight. Go out a few minutes early and look in the direction shown.' },
    ],
    faq: [
      { question: 'How do I see the Space Station from home?', answer: 'Choose your city and look for a pass marked as visible. You need a clear, dark sky but no telescope. The station looks like a bright, steady light that crosses the sky in a few minutes.' },
      { question: 'Where do the positions come from?', answer: 'Orbit data comes from CelesTrak. Your browser works out the position from it every second.' },
      { question: 'Can I track Starlink here?', answer: 'No. This page follows two space stations and Hubble. Starlink has thousands of satellites that move to new orbits often, so a simple list would not be reliable.' },
    ],
    keywords: ['iss tracker', 'space station tracker', 'where is the iss now', 'when will iss pass over me', 'hubble location', 'tiangong tracker', 'see space station tonight'],
  },
  {
    id: 'birthday-universe-explorer',
    name: 'Your Age on Other Planets',
    description: 'Enter your date of birth to see your age on all eight planets, your next birthday on each, and the Moon on the day you were born.',
    fullDescription:
      'Find out how old you would be on Mercury, Mars, Jupiter and the other planets, when your next birthday falls on each one, how many days you have lived, and what the Moon looked like on the day you were born.',
    categoryId: 'space-astronomy-tools',
    category: 'Space & Astronomy Tools',
    family: 'utility',
    icon: '🎂',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Enter your date of birth', text: 'Any date from 1900 until today works.' },
      { name: 'Read your age on each planet', text: 'Every card shows your age in that planet’s years and the date of your next birthday there.' },
    ],
    faq: [
      { question: 'Why is my age different on other planets?', answer: 'A year is one trip around the Sun. Mercury needs only 88 days, so you would have had many more birthdays there. Neptune needs about 165 of our years.' },
      { question: 'How is the Moon on my birthday worked out?', answer: 'The Moon repeats its shape about every 29.5 days. The page counts from a known new Moon to your date of birth, for noon in London. The shape can be slightly different at your exact time of birth.' },
      { question: 'Is my date of birth sent anywhere?', answer: 'No. Everything is worked out in your browser.' },
    ],
    keywords: ['age on other planets', 'how old am i on mars', 'planet age calculator', 'how many days have i lived', 'moon phase on my birthday', 'age on jupiter'],
  },
  {
    id: 'solar-system-explorer',
    name: 'Solar System Map',
    description: 'See where the eight planets are on any date from 1900 to 2050, and compare their size, day, year, moons and temperature.',
    fullDescription:
      'A map of the solar system seen from above, with each planet in its true direction for the date you pick. Press play to watch the planets move, and tap one to compare its size, day, year, moons and temperature with Earth.',
    categoryId: 'space-astronomy-tools',
    category: 'Space & Astronomy Tools',
    family: 'utility',
    icon: '🪐',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Pick a date', text: 'The map opens on today. Choose any date from 1900 to 2050, or press play.' },
      { name: 'Tap a planet', text: 'Its size, day, year, moons, temperature and distance from Earth appear beside the map.' },
    ],
    faq: [
      { question: 'Is the map to scale?', answer: 'The directions are real, but sizes and distances are not. At true scale the planets would be too small to see.' },
      { question: 'Which planet is the hottest?', answer: 'Venus, at about 464°C. Mercury is closer to the Sun, but the thick air on Venus holds the heat in.' },
      { question: 'Why does the distance from Earth keep changing?', answer: 'Each planet goes around the Sun at its own speed. Mars can be about 55 million km from us, or about 400 million km when it is on the other side of the Sun.' },
    ],
    keywords: ['solar system map', 'where are the planets today', 'planet positions by date', 'planet size comparison', 'planets of the solar system', 'distance to mars today'],
  },
];
