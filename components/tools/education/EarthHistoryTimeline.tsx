'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Hourglass, 
  Flame, 
  Compass, 
  Thermometer, 
  Wind, 
  Waves, 
  Search, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut,
  Sparkles,
  RotateCcw
} from 'lucide-react';

interface TimelineEvent {
  id: string;
  name: string;
  age: number; // in Millions of Years Ago (MYA)
  type: 'evolution' | 'extinction' | 'geological' | 'climate';
  description: string;
  icon: string;
}

interface Era {
  id: string;
  name: string;
  startAge: number; // in MYA
  endAge: number; // in MYA
  color: string;
  borderClass: string;
  bgGradient: string;
  description: string;
  oxygen: number; // percentage in atmosphere
  temp: number; // average temp in °C
  seaLevel: string; // text description
  events: TimelineEvent[];
}

const erasData: Era[] = [
  {
    id: 'hadean',
    name: 'Hadean Eon',
    startAge: 4600,
    endAge: 4000,
    color: 'bg-amber-900',
    borderClass: 'border-amber-900',
    bgGradient: 'from-amber-950 to-orange-950',
    description: 'Earth forms from the solar nebula. The planet surface is molten, undergoing constant volcanic eruptions and heavy asteroid bombardments. Liquid water begins to condense late in this eon.',
    oxygen: 0,
    temp: 220,
    seaLevel: 'No permanent liquid oceans',
    events: [
      { id: 'earth-form', name: 'Earth Forms', age: 4540, type: 'geological', description: 'Accretion of solar nebula material creates proto-Earth.', icon: '🪐' },
      { id: 'moon-form', name: 'Moon Forms', age: 4510, type: 'geological', description: 'Giant impact of planetary body Theia ejects debris that forms the Moon.', icon: '🌑' },
      { id: 'zircon-crystals', name: 'Oldest Minerals', age: 4400, type: 'geological', description: 'Crystallization of zircon grains, the oldest known materials on Earth.', icon: '💎' }
    ]
  },
  {
    id: 'archean',
    name: 'Archean Eon',
    startAge: 4000,
    endAge: 2500,
    color: 'bg-purple-905',
    borderClass: 'border-purple-800',
    bgGradient: 'from-purple-950 to-indigo-950',
    description: 'The Earth crust cools, allowing the formation of stable continents and permanent oceans. Microscopic single-celled life (anaerobic bacteria and archaea) emerges near deep thermal vents.',
    oxygen: 0.1,
    temp: 35,
    seaLevel: 'Global primitive shallow seas',
    events: [
      { id: 'first-life', name: 'First Life', age: 3800, type: 'evolution', description: 'Earliest chemical signatures of anaerobic unicellular organisms in oceanic vents.', icon: '🦠' },
      { id: 'stromatolites', name: 'Stromatolites Evolve', age: 3500, type: 'evolution', description: 'Photosynthetic cyanobacteria form reef-like structures, producing oxygen.', icon: '🪨' }
    ]
  },
  {
    id: 'proterozoic',
    name: 'Proterozoic Eon',
    startAge: 2500,
    endAge: 541,
    color: 'bg-emerald-900',
    borderClass: 'border-emerald-800',
    bgGradient: 'from-emerald-950 to-teal-950',
    description: 'Oxygen accumulates rapidly in the atmosphere, triggering the Great Oxidation Event. The first complex eukaryotic cells and multicellular organisms evolve, and global glaciations (Snowball Earth) cover the planet.',
    oxygen: 3,
    temp: 12,
    seaLevel: 'Fluctuating between ice-locked and open seas',
    events: [
      { id: 'great-oxidation', name: 'Great Oxidation Event', age: 2400, type: 'climate', description: 'Photosynthetic oxygen ruins anaerobic systems, precipitating ice ages.', icon: '❄️' },
      { id: 'eukaryotes', name: 'First Eukaryotes', age: 1600, type: 'evolution', description: 'Cells develop nucleated membranes, enabling sexual reproduction.', icon: '🧬' },
      { id: 'snowball-earth', name: 'Snowball Earth', age: 720, type: 'climate', description: 'Runaway ice-albedo glaciations freeze the entire planet surface.', icon: '🧊' },
      { id: 'ediacaran', name: 'Ediacaran Biota', age: 600, type: 'evolution', description: 'First diverse soft-bodied multicellular marine organisms emerge.', icon: '🪼' }
    ]
  },
  {
    id: 'paleozoic',
    name: 'Paleozoic Era',
    startAge: 541,
    endAge: 252,
    color: 'bg-teal-700',
    borderClass: 'border-teal-700',
    bgGradient: 'from-teal-900 to-green-950',
    description: 'An explosion of complex life forms (the Cambrian explosion). Plants, arthropods, and early amphibians colonize dry land. Massive carboniferous coal swamps cover continents. Ends with the largest mass extinction in Earth history.',
    oxygen: 25,
    temp: 20,
    seaLevel: 'High (+120m to +240m above modern)',
    events: [
      { id: 'cambrian-explosion', name: 'Cambrian Explosion', age: 541, type: 'evolution', description: 'Rapid evolutionary burst establishes major invertebrate body plans.', icon: '🐚' },
      { id: 'land-plants', name: 'Plants Colonize Land', age: 470, type: 'evolution', description: 'Primitive bryophytes move ashore, altering soil chemistry and climate.', icon: '🌱' },
      { id: 'tiktaalik', name: 'First Land Walkers', age: 375, type: 'evolution', description: 'Lobe-finned fish Tiktaalik crawls out of shallow swamps.', icon: '🦎' },
      { id: 'pangaea', name: 'Pangaea Forms', age: 300, type: 'geological', description: 'Tectonic drift merges all landmasses into a single supercontinent.', icon: '🗺️' },
      { id: 'permian-extinction', name: 'Permian Extinction', age: 252, type: 'extinction', description: 'Volcanic traps trigger runaway greenhouse warming; 95% of species die.', icon: '💀' }
    ]
  },
  {
    id: 'mesozoic',
    name: 'Mesozoic Era',
    startAge: 252,
    endAge: 66,
    color: 'bg-yellow-750',
    borderClass: 'border-yellow-700',
    bgGradient: 'from-amber-950 to-yellow-950',
    description: 'The Age of Reptiles and Dinosaurs. Supercontinent Pangaea rifts apart. Warm, tropical greenhouse conditions exist globally with no polar ice caps. Ends with a massive asteroid collision.',
    oxygen: 18,
    temp: 24,
    seaLevel: 'Very High (+200m above modern)',
    events: [
      { id: 'first-dinosaurs', name: 'Dinosaurs Evolve', age: 230, type: 'evolution', description: 'Therapsids give way to early specialized archosaurian reptiles.', icon: '🦖' },
      { id: 'pangaea-rift', name: 'Pangaea Splits', age: 175, type: 'geological', description: 'Supercontinent breaks into Laurasia and Gondwana, opening the Atlantic.', icon: '🌊' },
      { id: 'archaeopteryx', name: 'First Feathers', age: 150, type: 'evolution', description: 'Archaeopteryx shows transitional features between reptiles and birds.', icon: '🦅' },
      { id: 'chicxulub', name: 'Chicxulub Asteroid Impact', age: 66, type: 'extinction', description: 'A 10km asteroid strikes Yucatan, creating nuclear winter and wiping out dinosaurs.', icon: '☄️' }
    ]
  },
  {
    id: 'cenozoic',
    name: 'Cenozoic Era',
    startAge: 66,
    endAge: 0,
    color: 'bg-cyan-700',
    borderClass: 'border-cyan-700',
    bgGradient: 'from-cyan-950 to-blue-950',
    description: 'The Age of Mammals. Earth cools progressively, leading to Antarctic ice sheets and Pleistocene ice ages. Hominids evolve in East Africa, leading to modern humans and the Anthropocene.',
    oxygen: 21,
    temp: 15,
    seaLevel: 'Drops from +80m down to present baseline',
    events: [
      { id: 'petm-warming', name: 'PETM Extreme Warmth', age: 56, type: 'climate', description: 'Massive greenhouse carbon release spikes global temperatures.', icon: '🔥' },
      { id: 'antarctic-ice', name: 'Antarctica Freezes', age: 34, type: 'climate', description: 'Ocean currents isolate Antarctica, creating permanent southern ice cap.', icon: '🏔️' },
      { id: 'first-hominids', name: 'Hominids Evolve', age: 7, type: 'evolution', description: 'Early bipedal apes split from chimpanzee lineages.', icon: '🐒' },
      { id: 'homo-sapiens', name: 'Homo Sapiens Arrive', age: 0.3, type: 'evolution', description: 'Anatomically modern humans emerge, establishing global language.', icon: '🚶' },
      { id: 'ice-age-end', name: 'Last Ice Age Ends', age: 0.012, type: 'climate', description: 'Pleistocene glaciations retreat, allowing agricultural settlements.', icon: '🌾' }
    ]
  }
];

export default function EarthHistoryTimeline() {
  const [scalingMode, setScalingMode] = useState<'logarithmic' | 'linear'>('logarithmic');
  const [selectedEra, setSelectedEra] = useState<Era>(erasData[5]); // Default to Cenozoic
  const [zoom, setZoom] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Helper to map MYA age to percentage coordinate (Left = 4600 MYA, Right = 0 MYA)
  const getPositionPercentage = (age: number) => {
    if (scalingMode === 'linear') {
      return ((4600 - age) / 4600) * 100;
    } else {
      // Logarithmic scaling: compresses deep eons, expands Phanerozoic
      // Math.log10(age + 1)
      const logVal = Math.log10(age + 1);
      const maxLog = Math.log10(4601);
      return (1 - (logVal / maxLog)) * 100;
    }
  };

  // Sync Search Query with matching events and eras
  const filteredEvents = erasData
    .flatMap(era => era.events.map(ev => ({ ...ev, eraId: era.id })))
    .filter(ev => 
      ev.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

  // Deep Link syncing using URLSearchParams via client-side window history API safely on mount/change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const eraParam = params.get('era');
      if (eraParam) {
        const found = erasData.find(e => e.id.toLowerCase() === eraParam.toLowerCase());
        if (found) {
          setTimeout(() => {
            setSelectedEra(found);
          }, 0);
        }
      }
    }
  }, []);

  const selectEraAndPushState = (era: Era) => {
    setSelectedEra(era);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('era', era.id);
      window.history.pushState({}, '', url.toString());
    }
  };

  const handleSelectEvent = (event: TimelineEvent & { eraId: string }) => {
    const era = erasData.find(e => e.id === event.eraId);
    if (era) {
      selectEraAndPushState(era);
      // Auto-scroll logic: scroll timeline container to center the selected event
      if (scrollContainerRef.current) {
        const pct = getPositionPercentage(event.age);
        const containerWidth = scrollContainerRef.current.scrollWidth;
        const scrollTarget = (pct / 100) * containerWidth - scrollContainerRef.current.clientWidth / 2;
        scrollContainerRef.current.scrollTo({ left: scrollTarget, behavior: 'smooth' });
      }
    }
  };

  // Zoom control bounds
  const adjustZoom = (amount: number) => {
    setZoom(prev => Math.min(Math.max(prev + amount, 1), 6));
  };

  const handleReset = () => {
    setScalingMode('logarithmic');
    setSelectedEra(erasData[5]);
    setZoom(1);
    setSearchQuery('');
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ left: scrollContainerRef.current.scrollWidth, behavior: 'smooth' });
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('era');
      window.history.pushState({}, '', url.toString());
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center justify-center gap-2">
          <Hourglass className="h-7 w-7 text-indigo-500 animate-spin" style={{ animationDuration: '6s' }} />
          Geological Earth History Timeline
        </h1>
        <p className="text-sm text-slate-650 dark:text-slate-400">
          Navigate 4.5 billion years of paleoclimate transitions, mass extinctions, and evolutionary milestones.
        </p>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white dark:bg-slate-900/60 dark:backdrop-blur-md p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        
        {/* Toggle linear vs logarithmic scaling */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
          <button
            onClick={() => setScalingMode('logarithmic')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              scalingMode === 'logarithmic'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
            }`}
          >
            Logarithmic Scale (Readable)
          </button>
          <button
            onClick={() => setScalingMode('linear')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              scalingMode === 'linear'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
            }`}
          >
            Linear Scale (True Proportion)
          </button>
        </div>

        {/* Zoom & Search Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          
          {/* Zoom Buttons */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button 
              onClick={() => adjustZoom(-1)} 
              disabled={zoom === 1}
              className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-30 cursor-pointer"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="text-xs font-mono px-2 text-slate-655 dark:text-slate-350 select-none">
              Zoom: {zoom}x
            </span>
            <button 
              onClick={() => adjustZoom(1)} 
              disabled={zoom === 6}
              className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-30 cursor-pointer"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          {/* Reset button */}
          <button
            onClick={handleReset}
            className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-slate-600 dark:text-slate-300 cursor-pointer"
            title="Reset view"
            aria-label="Reset view"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          {/* Keyword Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search events (e.g. dinosaur)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-full sm:w-48"
            />
          </div>
        </div>
      </div>

      {/* Main Scrollable Timeline Track */}
      <div className="bg-white dark:bg-slate-900/60 dark:backdrop-blur-md p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        
        <div 
          ref={scrollContainerRef}
          className="overflow-x-auto overflow-y-hidden pb-4 select-none scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-850"
        >
          {/* Timeline Wrapper size dynamically scale with zoom factor */}
          <div 
            className="h-36 relative transition-all duration-300 ease-out min-w-full"
            style={{ width: `${100 * zoom}%`, minWidth: '600px' }}
          >
            
            {/* Horizontal Timeline Track */}
            <div className="absolute left-0 right-0 top-16 h-8 bg-slate-100 dark:bg-slate-850 rounded-lg overflow-hidden flex border border-slate-200 dark:border-slate-800 shadow-inner">
              {erasData.map((era) => {
                const startPct = getPositionPercentage(era.startAge);
                const endPct = getPositionPercentage(era.endAge);
                const widthPct = endPct - startPct;
                const isSelected = selectedEra.id === era.id;

                return (
                  <button
                    key={era.id}
                    onClick={() => selectEraAndPushState(era)}
                    style={{ 
                      left: `${startPct}%`, 
                      width: `${widthPct}%` 
                    }}
                    className={`absolute top-0 bottom-0 text-[10px] text-white flex items-center justify-center font-black transition-all hover:brightness-110 cursor-pointer overflow-hidden px-1 ${era.color} ${
                      isSelected ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900 z-10 scale-y-105' : 'opacity-85'
                    }`}
                  >
                    <span className="truncate">{era.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Event Markers Plot overlay */}
            {erasData.flatMap(era => era.events.map(ev => ({ ...ev, eraId: era.id }))).map(event => {
              const posPct = getPositionPercentage(event.age);
              const isCurrentEra = selectedEra.id === event.eraId;

              return (
                <button
                  key={event.id}
                  onClick={() => handleSelectEvent(event)}
                  style={{ left: `${posPct}%` }}
                  className={`absolute -translate-x-1/2 cursor-pointer transition-all z-20 ${
                    isCurrentEra ? 'z-20 scale-110' : 'opacity-40 hover:opacity-100'
                  } ${
                    event.type === 'extinction' ? 'top-2' : event.type === 'evolution' ? 'top-6' : 'top-10'
                  }`}
                >
                  <div className="group relative flex flex-col items-center">
                    {/* Event Icon/Marker */}
                    <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs shadow-md border ${
                      event.type === 'extinction' 
                        ? 'bg-rose-500/10 border-rose-500 text-rose-500' 
                        : event.type === 'evolution' 
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' 
                        : 'bg-indigo-500/10 border-indigo-500 text-indigo-500'
                    }`}>
                      {event.icon}
                    </div>

                    {/* Age marker flag */}
                    <span className="text-[9px] font-mono text-slate-450 dark:text-slate-400 mt-1 select-none">
                      {event.age >= 1 ? `${event.age}M` : `${event.age * 1000}k`}
                    </span>

                    {/* Popover Tooltip */}
                    <div className="absolute bottom-8 scale-0 group-hover:scale-100 transition-transform origin-bottom bg-slate-900 text-white rounded-lg p-2.5 text-[10px] w-48 shadow-lg border border-slate-800 z-50 pointer-events-none">
                      <div className="font-bold flex items-center gap-1">
                        <span>{event.icon}</span>
                        <span>{event.name}</span>
                      </div>
                      <div className="text-slate-400 font-mono text-[9px] mt-0.5">{event.age} Million Years Ago</div>
                      <p className="text-slate-300 mt-1 line-clamp-2 leading-relaxed">{event.description}</p>
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Time labels axis */}
            <div className="absolute left-0 right-0 bottom-0 h-4 flex justify-between px-2 text-[9px] font-mono text-slate-450 select-none border-t border-slate-100 dark:border-slate-800/80 pt-1">
              <span>4.6 Billion Years Ago (Formation)</span>
              <span>2.5 Billion</span>
              <span>1 Billion</span>
              <span>541 Million (Cambrian)</span>
              <span>252 Million</span>
              <span>66 Million</span>
              <span>Present Day</span>
            </div>

          </div>
        </div>

        {/* Live Search suggestions */}
        {searchQuery && (
          <div className="border border-indigo-500/10 bg-indigo-500/5 rounded-xl p-3 space-y-2">
            <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest flex items-center gap-1.5">
              <Search className="h-3 w-3" /> Found {filteredEvents.length} Matching Events
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredEvents.map(ev => (
                <button
                  key={ev.id}
                  onClick={() => handleSelectEvent(ev)}
                  className="flex items-center gap-2 p-2 bg-white dark:bg-slate-850 hover:bg-indigo-50/50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-left cursor-pointer transition-colors"
                >
                  <span className="text-sm">{ev.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-slate-800 dark:text-slate-200 truncate">{ev.name}</div>
                    <div className="text-[10px] text-slate-450 font-mono">{ev.age} MYA</div>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Detail dashboard panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Side: Environmental Gauges */}
        <div className="lg:col-span-4 flex flex-col bg-white dark:bg-slate-900/60 dark:backdrop-blur-md p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
            <Compass className="h-4 w-4" /> Paleoclimate Indicators
          </h3>

          <div className="space-y-4 flex-1 flex flex-col justify-center">
            
            {/* O2 Level Gauge */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-650 dark:text-slate-350 flex items-center gap-1 font-semibold">
                  <Wind className="h-3.5 w-3.5 text-sky-400" /> Atmospheric Oxygen (O₂)
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{selectedEra.oxygen}%</span>
              </div>
              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(selectedEra.oxygen / 35) * 100}%` }}
                  transition={{ duration: 0.6 }}
                  className="h-full bg-sky-400 rounded-full"
                />
              </div>
              <span className="text-[9px] text-slate-400 italic">
                {selectedEra.oxygen === 0 ? 'Anaerobic atmosphere, lethal to oxygen-breathing life.' : `Oxygen level at ${selectedEra.oxygen}% compared to 21% today.`}
              </span>
            </div>

            {/* Temperature Gauge */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-650 dark:text-slate-350 flex items-center gap-1 font-semibold">
                  <Thermometer className="h-3.5 w-3.5 text-rose-500" /> Global Avg Temp
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {selectedEra.temp > 100 ? `${selectedEra.temp}°C+` : `${selectedEra.temp}°C`}
                </span>
              </div>
              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  // Assume maximum temp in range is 250 for scaling
                  animate={{ width: `${Math.min((selectedEra.temp / 250) * 100, 100)}%` }}
                  transition={{ duration: 0.6 }}
                  className="h-full bg-rose-500 rounded-full"
                />
              </div>
              <span className="text-[9px] text-slate-400 italic">
                {selectedEra.temp > 100 ? 'Molten lava conditions, liquid oceans unstable.' : `Global baseline averages ${selectedEra.temp}°C (Modern Earth: 15°C).`}
              </span>
            </div>

            {/* Sea Level indicator */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-650 dark:text-slate-350 flex items-center gap-1 font-semibold">
                  <Waves className="h-3.5 w-3.5 text-indigo-400" /> Relative Sea Level
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-350 flex items-center gap-2">
                <Waves className="h-4 w-4 text-indigo-400 shrink-0" />
                <span>{selectedEra.seaLevel}</span>
              </div>
            </div>

          </div>
        </div>

        {/* Right Side: Selected Era Details */}
        <div className={`lg:col-span-8 flex flex-col p-6 rounded-2xl border bg-gradient-to-br shadow-sm justify-between ${selectedEra.bgGradient} ${selectedEra.borderClass}`}>
          <div className="space-y-4">
            
            {/* Header info */}
            <div className="flex justify-between items-start flex-wrap gap-2">
              <div>
                <span className="text-[10px] font-black bg-white/10 text-slate-200 px-2 py-0.5 rounded-full uppercase tracking-wider select-none">
                  {selectedEra.startAge} MYA — {selectedEra.endAge} MYA
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
                  {selectedEra.name}
                </h2>
              </div>
              <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-xs font-mono text-slate-300">
                Duration: {selectedEra.startAge - selectedEra.endAge} Million Years
              </div>
            </div>

            <p className="text-xs text-slate-250 leading-relaxed">
              {selectedEra.description}
            </p>

            {/* Events List in this Era */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" /> Milestone Events in this Era
              </h4>
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {selectedEra.events.map((event) => (
                  <div 
                    key={event.id}
                    className="p-3 bg-white/5 border border-white/10 hover:border-white/20 rounded-xl text-xs space-y-1 transition-all"
                  >
                    <div className="flex justify-between items-center font-bold text-white">
                      <div className="flex items-center gap-2">
                        <span>{event.icon}</span>
                        <span>{event.name}</span>
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider ${
                          event.type === 'extinction' ? 'bg-rose-500/20 text-rose-450 border border-rose-500/30' :
                          event.type === 'evolution' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                          'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                        }`}>
                          {event.type}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-300">{event.age} MYA</span>
                    </div>
                    <p className="text-slate-350 text-[11px] leading-relaxed">
                      {event.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Semantic markup helper for crawls */}
      <div className="sr-only">
        <h2>Geological Eras Timeline Index</h2>
        {erasData.map(era => (
          <article key={era.id}>
            <h3>{era.name}</h3>
            <p>Spans from {era.startAge} MYA to {era.endAge} MYA.</p>
            <p>{era.description}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
