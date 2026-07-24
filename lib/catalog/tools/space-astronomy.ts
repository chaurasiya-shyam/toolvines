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
    available: true,
    tags: ['new', 'popular'],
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
  {
    id: 'birthday-universe-explorer',
    name: 'Birthday Universe Explorer',
    description: 'Calculate your planetary age, heartbeats, and visualize the solar system alignment and moon phase at the moment of your birth.',
    fullDescription:
      'A viral personal astronomy dashboard. Calculates exact days lived, heartbeats, your age in planet years on Mars, Venus, and other solar system bodies, moon phases on your birth date, and planetary positions displayed on an interactive 3D constellation.',
    categoryId: 'space-astronomy-tools',
    category: 'Space & Astronomy Tools',
    family: 'utility',
    icon: '🌍',
    rating: 4.9,
    reviews: 198,
    featured: true,
    available: true,
    howToSteps: [
      {
        name: 'Enter Your Birthday Details',
        text: 'Input your birth date and optional time of birth into the input panel.',
      },
      {
        name: 'Analyze Planetary Ages',
        text: 'Review how many orbits other planets (like Mars, Jupiter, Saturn) completed compared to your Earth years.',
      },
      {
        name: 'View Birth Cosmic Alignment',
        text: 'Rotate the 3D solar system orbit simulation to observe planetary alignments and inspect the moon phase at your birth.',
      },
      {
        name: 'Download and Share Card',
        text: 'Generate and download a premium visual share card displaying your planetary statistics to post on social networks.',
      },
    ],
    faq: [
      {
        question: 'Why is my age different on other planets?',
        answer: 'Planetary years are determined by their orbital period—the time it takes a planet to complete one full revolution around the Sun. For example, Mars takes 687 Earth days to orbit the Sun, so your age in Mars years is roughly half your Earth age.',
      },
      {
        question: 'How is the Moon Phase calculated?',
        answer: 'The Moon phase is determined by the lunar cycle (synodic month) of approximately 29.53 days. We calculate the time elapsed between your birth date and a known base new moon epoch to estimate the illuminated fraction.',
      },
      {
        question: 'How is the heartbeat count calculated?',
        answer: 'We multiply the total minutes you have lived by a standard average human resting heart rate baseline of 80 beats per minute (BPM) to project a lifetime heartbeat estimate.',
      },
    ],
    keywords: [
      'birthday universe explorer',
      'age on other planets calculator',
      'how old am i on mars',
      'moon phase on birthday',
      'heartbeats since birth',
      'planetary alignment birthday',
      'free birthday universe explorer online',
      'online cosmic birthday profile generator free'
    ],
  },
  {
    id: 'sky-at-your-birth',
    name: 'Sky At Your Birth Constellation Map',
    description: 'Visualize constellations and planetary alignments matching the exact date and location of your birth.',
    fullDescription:
      'An educational interactive space charter plotting stellar constellations and planetary nodes matching any birth date, time, and city coordinates. Employs drag-to-explore 3D navigation and highlights major zodiac boundaries.',
    categoryId: 'space-astronomy-tools',
    category: 'Space & Astronomy Tools',
    family: 'utility',
    icon: '🌌',
    rating: 4.8,
    reviews: 110,
    featured: false,
    available: true,
    howToSteps: [
      {
        name: 'Input Birth Coordinates',
        text: 'Enter your birth date, time, and choose your birth location or coordinates.',
      },
      {
        name: 'Observe Celestial Sphere',
        text: 'Rotate the 3D star map dome to explore the night sky stars layout projected above your birth location.',
      },
      {
        name: 'Highlight Constellation Connections',
        text: 'Toggle constellation grid lines to overlay and identify key zodiac boundaries.',
      },
      {
        name: 'Download Star Map',
        text: 'Save a high-resolution canvas snapshot of your custom birth constellation map.',
      },
    ],
    faq: [
      {
        question: 'Are these star map calculations accurate?',
        answer: 'Yes, the map calculates sidereal time and celestial coordinate systems using standard mathematical models (Right Ascension and Declination) to position stars relative to your date and latitude.',
      },
      {
        question: 'What is a zodiac constellation?',
        answer: 'Zodiac constellations are the constellations along the ecliptic—the path the Sun appears to follow across the celestial sphere over the course of a year.',
      },
      {
        question: 'Does the time of birth affect the star map?',
        answer: 'Yes. Because the Earth rotates 360 degrees on its axis every 24 hours, the stars visible in the night sky shift by 15 degrees every hour. Accurate birth time is required to position the local horizon.',
      },
    ],
    keywords: [
      'sky at your birth',
      'star map birth date',
      'custom constellation map birthday',
      'zodiac alignment star map',
      'night sky birth city',
      'custom star chart'
    ],
  },
  {
    id: 'solar-system-explorer',
    name: 'Solar System 3D Explorer',
    description: 'Explore and zoom into an interactive 3D model of the solar system, comparing planetary sizes, orbits, and temperatures.',
    fullDescription:
      'An educational astronomy simulator showcasing our solar system. Renders realistic planet meshes orbiting the Sun in WebGL, with interactive zoom-to-focus triggers, orbital speed scaling, size comparisons, and telemetry panels.',
    categoryId: 'space-astronomy-tools',
    category: 'Space & Astronomy Tools',
    family: 'utility',
    icon: '☀️',
    rating: 4.9,
    reviews: 135,
    featured: true,
    available: true,
    howToSteps: [
      {
        name: 'Explore Solar System Scale',
        text: 'Review the 3D orbit simulation showing planets orbiting the central Sun node.',
      },
      {
        name: 'Select Planet to Focus',
        text: 'Click on any planet node to focus the 3D camera. Zoom and drag to inspect it.',
      },
      {
        name: 'Compare Physical Parameters',
        text: 'Open the analytics drawer to view size comparisons, mean temperatures, and atmospheric details.',
      },
      {
        name: 'Adjust Orbit Time Multiplier',
        text: 'Slide the orbit speed controls to speed up or slow down the solar system cycle speeds.',
      },
    ],
    faq: [
      {
        question: 'Are the distances in this 3D model to scale?',
        answer: 'Due to the vast size differences in the solar system, rendering orbits and planet sizes to the same scale is impractical (planets would be invisible dots). The explorer uses a normalized logarithmic scale for sizes and distances to make it visually clear and interactive.',
      },
      {
        question: 'Which is the hottest planet in the solar system?',
        answer: 'Venus is the hottest planet in our solar system, with a mean surface temperature of 464°C, even though Mercury is closer to the Sun. This is due to Venus\'s dense, carbon-dioxide-rich atmosphere that traps heat via a runaway greenhouse effect.',
      },
      {
        question: 'Why are gas giants so much larger than terrestrial planets?',
        answer: 'Terrestrial planets formed closer to the Sun, where intense solar winds swept away lighter gases, leaving only dense rocky material. Gas giants formed further out, allowing them to accumulate vast atmospheres of hydrogen and helium.',
      },
    ],
    keywords: [
      'solar system explorer 3d',
      'interactive planet simulator',
      'solar system orbits scale',
      'space scale visualizer',
      'hottest planet venus',
      'astronomy school tool'
    ],
  },
  {
    id: 'rocket-launch-simulator',
    name: 'Rocket Launch Profile Simulator',
    description: 'Simulate altitude and velocity flight curves for iconic orbital rockets with 2D stage separation particle engines.',
    fullDescription:
      'A rocketry physics simulator. Let\'s users launch Falcon 9, Saturn V, or Space Launch System (SLS) on simulated trajectories, logging real-time velocity, altitude, dynamic pressure (Max-Q), and booster separation stages.',
    categoryId: 'space-astronomy-tools',
    category: 'Space & Astronomy Tools',
    family: 'utility',
    icon: '🚀',
    rating: 4.8,
    reviews: 87,
    featured: false,
    available: true,
    howToSteps: [
      {
        name: 'Select Launch Vehicle',
        text: 'Choose your rocket type (e.g. Falcon 9, Saturn V, or SLS Heavy) from the launch control panel.',
      },
      {
        name: 'Ignition and Lift-off',
        text: 'Click Launch. Watch the rocket ignite and lift off with custom canvas thrust particle animations.',
      },
      {
        name: 'Track Flight Telemetry',
        text: 'Observe Recharts plotting altitude and speed in real-time, marking Max-Q (maximum dynamic pressure).',
      },
      {
        name: 'Trigger Stage Separation',
        text: 'Watch boosters separate and stage engines ignite. Monitor payload orbit entry confirmations.',
      },
    ],
    faq: [
      {
        question: 'What is Max-Q in rocket launches?',
        answer: 'Max-Q, or Maximum Dynamic Pressure, is the point during launch where the rocket experiences the peak mechanical stress due to the combination of the rocket\'s high velocity and the density of the atmosphere.',
      },
      {
        question: 'Why do rockets use multiple stages?',
        answer: 'According to the rocket equation, carrying empty fuel tanks is extremely heavy. Stage separation drops heavy structure as it empties, allowing subsequent engines to accelerate a much lighter payload in space.',
      },
      {
        question: 'How fast must a rocket travel to reach orbit?',
        answer: 'To enter Low Earth Orbit (LEO), a rocket must accelerate to orbital velocity, which is approximately 7.8 km/s or 28,000 km/h (Mach 23), balancing gravity with centrifugal force.',
      },
    ],
    keywords: [
      'rocket launch simulator',
      'falcon 9 launch telemetry profile',
      'stage separation simulation',
      'saturn v flight data graph',
      'rocket physics equation',
      'max q explanation'
    ],
  },
];
