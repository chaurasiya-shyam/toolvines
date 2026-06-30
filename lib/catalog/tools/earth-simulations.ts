import type { Tool } from '@/lib/catalog/types';

export const earthSimulationTools: Tool[] = [
  {
    id: 'earth-day-night-simulator',
    name: 'Earth Day & Night Simulator',
    description: 'Visualize the day/night terminator line in real-time on an interactive 2D world map with seasonal timeline controls.',
    fullDescription: 'An interactive geographical visualizer mapping the Earth\'s day/night boundary (terminator line) in real-time. Allows users to adjust the date slider to observe polar tilt changes and seasonal twilight shifts throughout the calendar year.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '🌓',
    rating: 4.9,
    reviews: 142,
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Observe Real-Time Boundary', text: 'Open the simulator to view the active day/night shading dividing the world map.' },
      { name: 'Scrub Date Timeline', text: 'Slide the calendar date controller to see how the terminator shifts during summer and winter solstices.' },
      { name: 'Toggle Timezone Grid', text: 'Enable timezone boundary lines to correlate local clocks with daylight thresholds.' }
    ],
    faq: [
      { question: 'What is the terminator line?', answer: 'The terminator (or twilight zone) is the moving line that divides the illuminated day side and the dark night side of a planetary body.' },
      { question: 'Why does the terminator angle shift during the year?', answer: 'Earth rotates on an axis tilted by 23.5 degrees relative to its orbital plane. This tilt causes the sun to rise higher in the northern hemisphere in June, and lower in December.' }
    ],
    keywords: ['earth day night simulator', 'day night map real time', 'sun terminator line map', 'solstice shadow simulator', 'seasonal daylight hours map']
  },
  {
    id: 'antipode-finder',
    name: 'Antipode Finder Map',
    description: 'Find the exact opposite point on Earth for any location. Discover what is directly underneath you.',
    fullDescription: 'A geography tool mapping exact terrestrial opposites. Click anywhere on the world map to instantly project its antipodal point on a synchronized dual map view, calculating core-tunneling straight distances.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '🌀',
    rating: 4.8,
    reviews: 198,
    featured: false,
    available: true,
    howToSteps: [
      { name: 'Select Base Location', text: 'Click anywhere on Map 1 or type coordinates to select your starting location.' },
      { name: 'Review Opposite Point', text: 'Inspect Map 2 showing the exact opposite point on the other side of the planet.' },
      { name: 'Calculate Distance', text: 'Check the straight-line distance calculated through the Earth\'s core.' }
    ],
    faq: [
      { question: 'What is an antipode?', answer: 'An antipode is the spot on the Earth\'s surface that is directly opposite to another location. A line connecting the two points passes straight through the center of the Earth.' },
      { question: 'Why do most antipodes land in the ocean?', answer: 'Because oceans cover over 70% of the Earth\'s surface, the vast majority of land coordinates have antipodes located in open water.' }
    ],
    keywords: ['antipode finder', 'opposite side of the earth map', 'what is directly below me', 'dig to China map', 'antipodal coordinates calculator', 'free antipode finder online', 'online antipode map calculator free']
  },
  {
    id: 'internet-route-simulator',
    name: 'Internet Route Map Simulator',
    description: 'Visualize how data travels across global undersea fiber-optic cables from your device to server data centers.',
    fullDescription: 'An educational traceroute simulation mapping undersea internet backbone cables. Enter any domain, and view an animated geographical routing hop connecting client devices to Edge CDNs, DNS services, and central servers.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '🌐',
    rating: 4.9,
    reviews: 154,
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Enter Domain Name', text: 'Input any website domain (e.g., google.com) in the address panel.' },
      { name: 'Animate Traceroute Hops', text: 'Click Trace. Observe data packet nodes travelling across submarine fiber routes.' },
      { name: 'Analyze Latency Logs', text: 'Inspect telemetry tables displaying network hops, estimated ping latency, and server locations.' }
    ],
    faq: [
      { question: 'Is this showing my actual network traceroute?', answer: 'No. Web browsers cannot execute ICMP traceroutes directly due to security sandboxing. This tool displays an illustrative routing simulation showing how traffic travels over undersea backbones.' },
      { question: 'How is domain location determined?', answer: 'The simulator performs a server-side IP lookup using domain name records and resolves the hosting provider\'s approximate latitude and longitude.' }
    ],
    keywords: ['internet route simulator', 'subsea cable map traceroute', 'how data travels globally map', 'undersea fiber network visualizer', 'ping hop simulator']
  },
  {
    id: 'flood-simulator',
    name: 'Sea Level Rise Flood Simulator',
    description: 'Simulate sea level rise impacts on coastal cities with interactive height controllers.',
    fullDescription: 'An environmental sea level rise visualizer. Slide the elevation controller from 0 to 20 meters to project flood boundaries across major global coastal metropolises.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '🌊',
    rating: 4.9,
    reviews: 215,
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Choose Coastal City', text: 'Select a preset low-lying city like Mumbai, New York, London, or Tokyo.' },
      { name: 'Set Sea Level Rise', text: 'Adjust the height slider to simulate different levels of glacial melting and ocean rises.' },
      { name: 'Analyze Flooded Areas', text: 'Observe colored contour masks identifying submerged districts and estimated displaced populations.' }
    ],
    faq: [
      { question: 'How is the flood overlay determined?', answer: 'We map geographical coordinates against global terrain elevation datasets. Land below the chosen sea level height threshold is marked as flooded.' },
      { question: 'What is the projected sea level rise?', answer: 'IPCC models estimate global mean sea levels will rise between 0.5 to 1.0 meters by 2100 depending on carbon emission trajectories.' }
    ],
    keywords: ['sea level rise flood simulator', 'coastal flooding map interactive', 'elevation flood zone map', 'climate change ocean rise simulator', 'glacier melt flood map']
  },
  {
    id: 'world-population-simulator',
    name: 'World Population Simulator',
    description: 'Track real-time global population growth, compare density metrics, and project birth/death counts.',
    fullDescription: 'A dynamic demographics calculator. Animates a real-time global population ticker and features an interactive choropleth world map coloring countries by current population bracket.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '📊',
    rating: 4.8,
    reviews: 130,
    featured: false,
    available: true,
    howToSteps: [
      { name: 'Inspect Ticking Counter', text: 'Watch the live global census estimate update in real-time.' },
      { name: 'Explore Density Map', text: 'Hover over the interactive world map countries to view current counts and densities.' },
      { name: 'Review Future Projections', text: 'Examine line graphs projecting population shifts towards 2100.' }
    ],
    faq: [
      { question: 'How is the live count calculated?', answer: 'We extrapolate the live counter using latest census baselines provided by the United Nations combined with average net growth rates (roughly 2.5 births/second net).' },
      { question: 'When is global population expected to peak?', answer: 'Demographic models project the human population will peak around 10.4 billion in the 2080s and plateau through 2100.' }
    ],
    keywords: ['world population simulator', 'live population counter map', 'country population density chart', 'global growth projections 2100', 'birth death rate counter']
  },
  // What If Scenarios
  {
    id: 'what-if-earth-stopped-spinning',
    name: 'What If Earth Stopped Spinning Simulator',
    description: 'Explore the scientific outcomes if the Earth ceased rotation, mapping ocean migrations and atmospheric friction.',
    fullDescription: 'An engaging space scenario explainer. Adjust the slowdown duration to simulate centrifugal collapse, resulting in ocean migrations towards poles, massive supercontinents, and extreme daylight-night cycle shifts.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '🛑',
    rating: 4.9,
    reviews: 231,
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Set Slowdown Rate', text: 'Select whether the spin halt occurs instantly or gradually over a year.' },
      { name: 'Observe Landmass Changes', text: 'Review how oceans drain into the polar basins, forming an equator-encircling continent.' },
      { name: 'Inspect Survival Telemetry', text: 'Read the scientific breakdown of atmospheric friction speeds (up to 1,600 km/h) and temperature extremes.' }
    ],
    faq: [
      { question: 'What would happen to the atmosphere if Earth stopped instantly?', answer: 'Atmospheric winds would continue moving at Earth\'s original rotational speed (about 1,670 km/h at the equator), creating supersonic windstorms that would destroy structures.' },
      { question: 'Where would oceans go?', answer: 'Without centrifugal force, oceans would migrate towards the poles where gravity is strongest, leaving a dry equatorial land belt.' }
    ],
    keywords: ['what if earth stopped spinning', 'what would happen if rotation ceased', 'ocean migration equator map', 'earth spin stop outcome', 'planetary science simulations']
  },
  {
    id: 'what-if-moon-disappeared',
    name: 'What If Moon Disappeared Simulator',
    description: 'Simulate Earth without its lunar companion, estimating tide collapses, axis instability, and dark skies.',
    fullDescription: 'An interactive scientific scenario. Demonstrates tidal decreases (up to 66% drop), sky brightness collapses, and long-term Earth axial precession instability.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '🌑',
    rating: 4.8,
    reviews: 144,
    featured: false,
    available: true,
    howToSteps: [
      { name: 'Trigger Moon Removal', text: 'Toggle the Moon node off and view immediate oceanic wave changes.' },
      { name: 'Track Axial Precession', text: 'Fast forward planetary time to see Earth\'s axis wobble, creating chaotic seasons.' },
      { name: 'Analyze Ecosystem Impacts', text: 'Review nocturnal predator and marine spawning breakdown data.' }
    ],
    faq: [
      { question: 'Would we still have tides without the Moon?', answer: 'Yes, but they would be much smaller. Solar gravity would still generate tides about 1/3 the height of our current lunar-driven tides.' },
      { question: 'How does the Moon stabilize Earth\'s axis?', answer: 'The Moon\'s gravitational pull acts as a stabilizing gyroscope, keeping Earth\'s axial tilt locked near 23.5 degrees and preventing extreme seasonal swings.' }
    ],
    keywords: ['what if the moon disappeared', 'earth without moon simulation', 'lunar tide collapse calculator', 'planetary axial wobble simulator', 'night sky brightness dark']
  },
  {
    id: 'what-if-gravity-doubled',
    name: 'What If Gravity Doubled Simulator',
    description: 'Explore a high-gravity Earth, calculating atmospheric compression, weight increases, and structural collapses.',
    fullDescription: 'A physics sandbox. Double the Earth\'s gravity parameter to see immediate structural collapses of cities, atmospheric compression curves, and biological limits.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '⚖️',
    rating: 4.9,
    reviews: 187,
    featured: false,
    available: true,
    howToSteps: [
      { name: 'Adjust Gravity G-Multiplier', text: 'Slide the gravity constant from 1G to 3G.' },
      { name: 'Inspect Structural Safety', text: 'Watch mock bridges and buildings fail under load stress changes.' },
      { name: 'Review Biological Tolerances', text: 'Check heart rate demands, bone fracture index, and animal sizes.' }
    ],
    faq: [
      { question: 'What would happen to trees in double gravity?', answer: 'Trees would have a much lower maximum height limit (around 15-20 meters) because pumping water upward against double gravity requires far more pressure.' },
      { question: 'Would pressure double?', answer: 'Yes, atmospheric column weight would compress, increasing surface air pressure and making the air extremely dense and humid.' }
    ],
    keywords: ['what if gravity doubled', 'high gravity simulator physics', 'g-force weight calculator', 'atmospheric compression gravity', 'structural weight load failure']
  },
  {
    id: 'what-if-earth-was-twice-bigger',
    name: 'What If Earth Was Twice Bigger Simulator',
    description: 'Simulate Earth with double its radius, displaying gravity adjustments, thick clouds, and mass changes.',
    fullDescription: 'A space simulation calculating a super-Earth outcome. Adjust the planetary radius to estimate how mass increases 8-fold, surface gravity doubles, and air columns become denser.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '🪐',
    rating: 4.8,
    reviews: 120,
    featured: false,
    available: true,
    howToSteps: [
      { name: 'Adjust Earth Radius', text: 'Set Earth\'s radius up to 2x (approx 12,700 km).' },
      { name: 'Observe Core Density', text: 'Track mass adjustments and see surface escape velocity rise.' },
      { name: 'Compare Escaping Satellites', text: 'Inspect why chemical rockets are unable to exit the thick atmosphere.' }
    ],
    faq: [
      { question: 'Why does doubling radius multiply mass by 8?', answer: 'Volume scales with the cube of the radius ($V = \\frac{4}{3}\\pi r^3$). Doubling radius multiplies volume (and mass, assuming equal density) by $2^3 = 8$.' },
      { question: 'Could we launch rockets from a super-Earth?', answer: 'It would be nearly impossible. Escape velocity would rise from 11.2 km/s to 15.8 km/s, requiring chemical fuels heavier than the rocket payload.' }
    ],
    keywords: ['what if earth was twice as big', 'super earth simulator', 'escape velocity calculator', 'planetary mass scaling volume', 'heavy rocket launching limit']
  },
  {
    id: 'what-if-humans-lived-200-years',
    name: 'What If Humans Lived 200 Years Simulator',
    description: 'Explore the socio-economic and demographic changes if the human lifespan doubled.',
    fullDescription: 'A demographic scenario planner simulating human longevity. Adjust lifespans to map retirement ages, population booms, and carbon footprint increases.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '⏳',
    rating: 4.9,
    reviews: 167,
    featured: false,
    available: true,
    howToSteps: [
      { name: 'Increase Lifespan Parameter', text: 'Slide average lifespan values from 80 years up to 250 years.' },
      { name: 'View Demographics Pyramid', text: 'Observe aging shifts, retirement thresholds, and generation overlap.' },
      { name: 'Analyze Resource Stress', text: 'Review global resource demand, agricultural requirements, and city housing counts.' }
    ],
    faq: [
      { question: 'Would population double instantly?', answer: 'No, population growth depends on birth rates. However, a prolonged lifespan means death rates drop dramatically, leading to a steady, rapid compounding growth over 100 years.' },
      { question: 'What would happen to retirement ages?', answer: 'To keep pension systems solvent, retirement ages would likely shift from 65 to 140, leading to a longer active workforce period.' }
    ],
    keywords: ['what if humans lived 200 years', 'longevity population simulator', 'retirement age index calculation', 'resource consumption forecast model', 'demographic age pyramid shift']
  },
  {
    id: 'what-if-dinosaurs-never-went-extinct',
    name: 'What If Dinosaurs Never Went Extinct Simulator',
    description: 'Simulate Earth if the Chicxulub asteroid missed, charting mammal limits and reptile evolutionary branches.',
    fullDescription: 'An evolutionary scenario guide. Renders a branching scroll timeline showing what would happen if the dinosaur extinction asteroid missed Earth.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '🦖',
    rating: 4.8,
    reviews: 201,
    featured: false,
    available: true,
    howToSteps: [
      { name: 'Adjust Asteroid Impact Size', text: 'Set asteroid diameter to 0 km to trigger the "miss" scenario.' },
      { name: 'Follow Timeline Scroll', text: 'Read step-by-step evolutionary progressions of dinosaurs and early primates.' },
      { name: 'Analyze Reptilian Intelligence', text: 'Inspect projections of theropod cognitive branches and ecological biomes.' }
    ],
    faq: [
      { question: 'Would humans have evolved?', answer: 'Highly unlikely. Mammals stayed small and nocturnal for millions of years to avoid dinosaur predation. Without the asteroid wipeout, primates would not have expanded into open niches.' },
      { question: 'Would dinosaurs survive ice ages?', answer: 'Yes, many small, feathered dinosaurs were already adapted to colder regions and would have evolved thicker insulation layers.' }
    ],
    keywords: ['what if dinosaurs never went extinct', 'chicxulub asteroid miss timeline', 'theropod evolution branches', 'why mammals remained small', 'alternative geology biomes']
  },
  {
    id: 'country-stats',
    name: 'Country Statistics & Comparison Engine',
    description: 'Explore live population, GDP, life expectancy, and digital adoption statistics, and compare countries side-by-side.',
    fullDescription: 'A comprehensive demographics and economic profiles analyzer. Search 200+ countries, compare key metrics like GDP growth, literacy rate, internet adoption, and carbon footprints, and view ranked global dashboards.',
    categoryId: 'earth-simulation-tools',
    category: 'Earth, Geography & Simulation Tools',
    family: 'utility',
    icon: '🌍',
    rating: 4.9,
    reviews: 84,
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Search or Select Country', text: 'Choose any country from the global list to view its economic and demographic indicators.' },
      { name: 'Compare Side-by-Side', text: 'Select two countries to compare metrics like GDP, life expectancy, and literacy side-by-side.' },
      { name: 'Explore Global Rankings', text: 'View ranked tables of the top countries by GDP, population, and other key indicators.' }
    ],
    faq: [
      { question: 'Where does the data come from?', answer: 'The engine pulls live, real-time datasets directly from the World Bank Open Data API and REST Countries API, requiring no private API keys.' },
      { question: 'Are the comparisons updated automatically?', answer: 'Yes, the data is fetched dynamically and represents the most recent annual indicators published by international organizations.' }
    ],
    keywords: ['country statistics compare tool', 'economic profiles gdp life expectancy', 'population comparison table online', 'global country rankings dashboard', 'gdp per capita density checker']
  }
];
