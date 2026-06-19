'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  Brain, 
  Wind, 
  Bone, 
  Sparkles, 
  Layers, 
  Activity, 
  Info, 
  Dna,
  Zap
} from 'lucide-react';

interface OrganDetail {
  name: string;
  system: string;
  latinName: string;
  description: string;
  functions: string[];
  facts: string[];
  color: string;
}

const organData: Record<string, OrganDetail> = {
  brain: {
    name: 'Brain',
    system: 'Nervous System',
    latinName: 'Cerebrum',
    description: 'The primary control center of the body. It processes sensory information, regulates blood pressure and breathing, and hosts cognitive functions, memory, emotions, and consciousness.',
    functions: [
      'Controls thoughts, memory, speech, and movement',
      'Regulates autonomic functions (breathing, heart rate, digestion)',
      'Interprets inputs from the five primary senses'
    ],
    facts: [
      'The brain generates about 23 watts of electrical power when awake—enough to power a small lightbulb.',
      'It contains roughly 86 billion neurons communicating via trillions of synapses.',
      'Although it represents only 2% of body weight, it consumes 20% of the body\'s energy.'
    ],
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/30'
  },
  heart: {
    name: 'Heart',
    system: 'Circulatory System',
    latinName: 'Cor',
    description: 'A muscular pump that forces oxygenated blood through arteries to body tissues and receives deoxygenated blood back via veins to pump to the lungs.',
    functions: [
      'Pumps oxygenated blood to body tissues',
      'Pumps deoxygenated blood to the lungs for gas exchange',
      'Maintains systemic blood pressure and cardiac output'
    ],
    facts: [
      'The heart beats about 100,000 times a day, pumping around 7,500 liters (2,000 gallons) of blood.',
      'It has its own electrical conduction system, meaning it can beat even if detached from the body.',
      'Cardiac muscle cells do not regenerate easily, making damage from heart attacks largely permanent.'
    ],
    color: 'text-rose-500 bg-rose-500/10 border-rose-500/30'
  },
  lungs: {
    name: 'Lungs',
    system: 'Respiratory System',
    latinName: 'Pulmones',
    description: 'A pair of spongy, air-filled organs located on either side of the chest that facilitate rapid gas exchange, extracting oxygen from inhaled air and expelling carbon dioxide.',
    functions: [
      'Extracts oxygen from the atmosphere into the bloodstream',
      'Excretes carbon dioxide waste from venous blood',
      'Helps regulate the pH balance of blood and bodily fluids'
    ],
    facts: [
      'If flattened out entirely, the surface area of both lungs is roughly equal to a tennis court.',
      'Lungs are the only organs in the human body light enough to float on water.',
      'A chemical compound called surfactant prevents the alveoli (air sacs) from collapsing during exhalation.'
    ],
    color: 'text-sky-400 bg-sky-500/10 border-sky-500/30'
  },
  spine: {
    name: 'Spinal Cord',
    system: 'Nervous System',
    latinName: 'Medulla Spinalis',
    description: 'A long, thin bundle of nervous tissue and support cells that extends from the brainstem. It functions as the primary highway for transmission of neural signals between the brain and the rest of the body.',
    functions: [
      'Transmits sensory signals from the body up to the brain',
      'Routes motor commands from the brain down to muscles',
      'Coordinates spinal reflexes independent of brain input'
    ],
    facts: [
      'The spinal cord is highly protected, surrounded by three layers of membranes (meninges) and cerebrospinal fluid.',
      'It contains its own independent neural circuits that coordinate walking and quick withdraw reflexes.',
      'Unlike peripheral nerves, the spinal cord has extremely limited capacity to heal if severed.'
    ],
    color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30'
  },
  stomach: {
    name: 'Stomach',
    system: 'Digestive System',
    latinName: 'Ventriculus',
    description: 'A muscular J-shaped sac that performs mechanical and chemical breakdown of food, mixing it with gastric juices to form chyme before passing it to the small intestine.',
    functions: [
      'Temporarily stores ingested food and liquid',
      'Secretes hydrochloric acid and enzymes to digest proteins',
      'Churns food through muscular contractions'
    ],
    facts: [
      'Gastric acid (hydrochloric acid) is strong enough to dissolve metal, including razor blades.',
      'To prevent digesting itself, the stomach lining produces a thick protective layer of alkaline mucus.',
      'The stomach lining is completely replaced every 3 to 4 days.'
    ],
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
  },
  pelvis: {
    name: 'Pelvis / Skeleton',
    system: 'Skeletal System',
    latinName: 'Pelvis Bony Ring',
    description: 'A robust skeletal basin that connects the spinal column to the lower limbs, supporting the upper body load and protecting vital abdominal and reproductive organs.',
    functions: [
      'Transfers body weight from axial skeleton to lower limbs',
      'Protects reproductive, urinary, and lower digestive organs',
      'Serves as critical attachment points for major leg and core muscles'
    ],
    facts: [
      'The shape of the pelvis is the most reliable skeletal indicator of biological sex in forensic anthropology.',
      'It acts as the anchor point for the femur (thigh bone), which is the strongest and longest bone in the body.',
      'The pelvis is formed by three fused bones: the ilium, ischium, and pubis.'
    ],
    color: 'text-slate-350 bg-slate-350/10 border-slate-350/30'
  }
};

export default function HumanBodyExplorer() {
  const [activeLayers, setActiveLayers] = useState<Record<string, boolean>>({
    skeletal: true,
    muscular: false,
    circulatory: true,
    nervous: false,
    respiratory: true,
  });

  const [selectedOrgan, setSelectedOrgan] = useState<string | null>(null);
  const [isBeating, setIsBeating] = useState<boolean>(false);
  const [isSparking, setIsSparking] = useState<boolean>(false);
  const [breathStage, setBreathStage] = useState<'normal' | 'inhale' | 'exhale'>('normal');

  const toggleLayer = (layer: string) => {
    setActiveLayers(prev => ({
      ...prev,
      [layer]: !prev[layer]
    }));
  };

  const triggerHeartbeat = () => {
    setIsBeating(true);
    setTimeout(() => setIsBeating(false), 2000);
  };

  const triggerNeuralImpulse = () => {
    setIsSparking(true);
    setTimeout(() => setIsSparking(false), 1500);
  };

  const triggerBreath = () => {
    setBreathStage('inhale');
    setTimeout(() => {
      setBreathStage('exhale');
      setTimeout(() => {
        setBreathStage('normal');
      }, 1500);
    }, 1500);
  };

  const currentOrganInfo = selectedOrgan ? organData[selectedOrgan] : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center justify-center gap-2">
          <Dna className="h-7 w-7 text-indigo-500 animate-pulse" />
          Human Body Anatomical Explorer
        </h1>
        <p className="text-sm text-slate-650 dark:text-slate-400">
          Toggle individual anatomical systems, click highlighted organs to reveal facts, and trigger simulations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Control Panel */}
        <div className="lg:col-span-3 flex flex-col gap-4 bg-white dark:bg-slate-900/60 dark:backdrop-blur-md p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm justify-between">
          <div className="space-y-4">
            <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Layers className="h-4 w-4" /> Systems Control
            </h2>
            
            <div className="space-y-2.5">
              {[
                { id: 'skeletal', label: 'Skeletal System', icon: <Bone className="h-4 w-4" />, color: 'text-slate-400', border: 'border-slate-350' },
                { id: 'muscular', label: 'Muscular System', icon: <Activity className="h-4 w-4" />, color: 'text-rose-450', border: 'border-rose-400' },
                { id: 'circulatory', label: 'Circulatory System', icon: <Heart className="h-4 w-4" />, color: 'text-rose-500', border: 'border-red-500' },
                { id: 'nervous', label: 'Nervous System', icon: <Sparkles className="h-4 w-4" />, color: 'text-amber-400', border: 'border-yellow-450' },
                { id: 'respiratory', label: 'Respiratory System', icon: <Wind className="h-4 w-4" />, color: 'text-sky-400', border: 'border-sky-400' },
              ].map(layer => {
                const isActive = activeLayers[layer.id];
                return (
                  <button
                    key={layer.id}
                    onClick={() => toggleLayer(layer.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all duration-200 text-left cursor-pointer ${
                      isActive 
                        ? `bg-slate-50 dark:bg-slate-850/60 ${layer.border} shadow-sm font-semibold` 
                        : 'bg-transparent border-slate-200 dark:border-slate-800 opacity-60 hover:opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`${layer.color} ${isActive ? 'scale-110' : ''} transition-transform`}>
                        {layer.icon}
                      </span>
                      <span className="text-xs text-slate-800 dark:text-slate-200">{layer.label}</span>
                    </div>
                    <div className={`h-4 w-8 rounded-full p-0.5 transition-colors duration-200 ${isActive ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`}>
                      <div className={`h-3 w-3 rounded-full bg-white transition-transform duration-200 ${isActive ? 'translate-x-4' : 'translate-x-0'}`} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Simulation Triggers */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Simulations</h3>
            
            <button
              onClick={triggerHeartbeat}
              disabled={isBeating || !activeLayers.circulatory}
              className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                activeLayers.circulatory 
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-500 hover:bg-rose-500/20' 
                  : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-400 cursor-not-allowed'
              }`}
            >
              <Heart className={`h-4 w-4 ${isBeating ? 'animate-bounce' : ''}`} />
              {isBeating ? 'Circulating...' : 'Pulse Heartbeat'}
            </button>

            <button
              onClick={triggerNeuralImpulse}
              disabled={isSparking || !activeLayers.nervous}
              className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                activeLayers.nervous 
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-500 hover:bg-amber-500/20' 
                  : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-400 cursor-not-allowed'
              }`}
            >
              <Zap className={`h-4 w-4 ${isSparking ? 'animate-pulse' : ''}`} />
              {isSparking ? 'Sparking...' : 'Neural Impulse'}
            </button>

            <button
              onClick={triggerBreath}
              disabled={breathStage !== 'normal' || !activeLayers.respiratory}
              className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                activeLayers.respiratory 
                  ? 'bg-sky-500/10 border-sky-500/30 text-sky-400 hover:bg-sky-500/20' 
                  : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-400 cursor-not-allowed'
              }`}
            >
              <Wind className={`h-4 w-4 ${breathStage !== 'normal' ? 'animate-pulse' : ''}`} />
              {breathStage === 'inhale' ? 'Inhaling...' : breathStage === 'exhale' ? 'Exhaling...' : 'Breath Cycle'}
            </button>
          </div>
        </div>

        {/* Center SVG Silhouette Diagram */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center bg-white dark:bg-slate-900/60 dark:backdrop-blur-md p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative min-h-[550px]">
          
          {/* Label pointer hints */}
          <div className="absolute top-4 left-4 bg-slate-100 dark:bg-slate-850 px-2 py-1 rounded text-[10px] text-slate-500 border border-slate-200 dark:border-slate-800 flex items-center gap-1 select-none">
            <Info className="h-3 w-3" /> Click organs to view details
          </div>

          <div className="w-full max-w-[280px] aspect-[1/2] relative">
            <svg 
              viewBox="0 0 300 600" 
              className="w-full h-full drop-shadow-[0_4px_12px_rgba(0,0,0,0.15)] dark:drop-shadow-[0_4px_20px_rgba(0,0,0,0.4)]"
            >
              {/* Silhouette Backdrop (Always visible) */}
              <path 
                d="M150,40 C175,40 185,55 185,75 C185,95 178,105 168,112 C168,112 188,118 200,122 C215,128 222,145 220,165 L242,260 C246,275 255,290 255,305 C255,315 245,318 238,308 L222,230 L220,320 C220,335 208,345 192,345 L190,440 L188,540 C187,555 194,562 195,570 C195,575 180,575 172,572 L165,490 L160,440 L150,370 L140,440 L135,490 L128,572 C120,575 105,575 105,570 C106,562 113,555 112,540 L110,440 L108,320 L92,308 C85,318 75,315 75,305 C75,290 84,275 88,260 L110,165 C108,145 115,128 130,122 C142,118 162,112 162,112 C152,105 145,95 145,75 C145,55 155,40 150,40 Z" 
                fill="currentColor" 
                className="text-slate-100 dark:text-slate-800/40 transition-colors duration-300"
                stroke="currentColor"
                strokeWidth="1.5"
              />

              {/* SKELETAL LAYER */}
              {activeLayers.skeletal && (
                <g className="transition-opacity duration-300">
                  {/* Skull */}
                  <ellipse 
                    cx="150" 
                    cy="72" 
                    rx="18" 
                    ry="20" 
                    fill="none" 
                    stroke={selectedOrgan === 'brain' ? '#f59e0b' : '#e2e8f0'} 
                    strokeWidth="2.5" 
                  />
                  {/* Jaw */}
                  <path d="M138,82 L150,90 L162,82" fill="none" stroke="#e2e8f0" strokeWidth="2.5" />
                  
                  {/* Spine */}
                  <path 
                    d="M150,92 L150,290" 
                    stroke={selectedOrgan === 'spine' ? '#fbbf24' : '#e2e8f0'} 
                    strokeWidth="5" 
                    strokeDasharray="4 2"
                    className="cursor-pointer hover:stroke-yellow-400 transition-colors"
                    onClick={() => setSelectedOrgan('spine')}
                  />

                  {/* Rib Cage */}
                  <g stroke="#cbd5e1" strokeWidth="2" fill="none">
                    <path d="M135,135 Q150,140 165,135" />
                    <path d="M130,150 Q150,157 170,150" />
                    <path d="M125,165 Q150,174 175,165" />
                    <path d="M125,180 Q150,191 175,180" />
                    <path d="M127,195 Q150,207 173,195" />
                    <path d="M130,210 Q150,222 170,210" />
                  </g>

                  {/* Clavicles */}
                  <path d="M115,118 Q150,128 185,118" fill="none" stroke="#e2e8f0" strokeWidth="2" />

                  {/* Pelvis */}
                  <path 
                    d="M125,290 L175,290 L170,305 L165,325 L135,325 L130,305 Z" 
                    fill="none" 
                    stroke={selectedOrgan === 'pelvis' ? '#818cf8' : '#e2e8f0'} 
                    strokeWidth="3.5" 
                    className="cursor-pointer hover:stroke-indigo-400 transition-colors"
                    onClick={() => setSelectedOrgan('pelvis')}
                  />
                  <ellipse cx="138" cy="305" rx="5" ry="7" fill="none" stroke="#cbd5e1" strokeWidth="2" />
                  <ellipse cx="162" cy="305" rx="5" ry="7" fill="none" stroke="#cbd5e1" strokeWidth="2" />

                  {/* Limbs: Arms */}
                  <path d="M115,120 L92,185 L78,250" fill="none" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
                  <path d="M185,120 L208,185 L222,250" fill="none" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />

                  {/* Limbs: Legs */}
                  <path d="M135,325 L128,425 L124,530" fill="none" stroke="#e2e8f0" strokeWidth="4.5" strokeLinecap="round" />
                  <path d="M165,325 L172,425 L176,530" fill="none" stroke="#e2e8f0" strokeWidth="4.5" strokeLinecap="round" />
                </g>
              )}

              {/* MUSCULAR LAYER */}
              {activeLayers.muscular && (
                <g className="transition-opacity duration-300">
                  {/* Chest muscles */}
                  <path d="M118,126 C132,126 148,131 148,155 C135,155 118,144 118,126 Z" fill="#f43f5e" opacity="0.6" />
                  <path d="M182,126 C168,126 152,131 152,155 C165,155 182,144 182,126 Z" fill="#f43f5e" opacity="0.6" />
                  
                  {/* Abdominal wall */}
                  <g fill="#f43f5e" opacity="0.65">
                    <rect x="135" y="170" width="13" height="11" rx="2" />
                    <rect x="152" y="170" width="13" height="11" rx="2" />
                    <rect x="135" y="185" width="13" height="11" rx="2" />
                    <rect x="152" y="185" width="13" height="11" rx="2" />
                    <rect x="135" y="200" width="13" height="11" rx="2" />
                    <rect x="152" y="200" width="13" height="11" rx="2" />
                  </g>

                  {/* Shoulders */}
                  <path d="M102,120 Q116,112 120,135 Q110,135 102,120" fill="#e11d48" opacity="0.7" />
                  <path d="M198,120 Q184,112 180,135 Q190,135 198,120" fill="#e11d48" opacity="0.7" />

                  {/* Arms muscles */}
                  <path d="M112,138 L95,190 L98,198 L116,145 Z" fill="#e11d48" opacity="0.6" />
                  <path d="M188,138 L205,190 L202,198 L184,145 Z" fill="#e11d48" opacity="0.6" />

                  {/* Legs: Quadriceps */}
                  <path d="M128,335 L120,415 C132,418 140,415 142,400 L144,340 Z" fill="#f43f5e" opacity="0.7" />
                  <path d="M172,335 L180,415 C168,418 160,415 158,400 L156,340 Z" fill="#f43f5e" opacity="0.7" />
                </g>
              )}

              {/* RESPIRATORY LAYER */}
              {activeLayers.respiratory && (
                <g className="transition-opacity duration-300">
                  {/* Trachea */}
                  <path d="M150,92 L150,126" stroke="#94a3b8" strokeWidth="2.5" fill="none" />
                  
                  {/* Lungs */}
                  <motion.g
                    animate={breathStage === 'inhale' ? { scale: 1.15, x: -3.5, y: -2 } : breathStage === 'exhale' ? { scale: 0.95, x: 1, y: 1 } : { scale: 1 }}
                    transition={{ duration: 1.5, ease: 'easeInOut' }}
                    className="origin-[150px_145px]"
                  >
                    {/* Left lung */}
                    <path 
                      d="M147,126 C138,126 122,135 122,165 C122,185 138,190 147,185 Z" 
                      fill="#0284c7" 
                      opacity={selectedOrgan === 'lungs' ? 0.9 : 0.65} 
                      className="cursor-pointer hover:opacity-90 transition-all"
                      onClick={() => setSelectedOrgan('lungs')}
                    />
                    {/* Right lung */}
                    <path 
                      d="M153,126 C162,126 178,135 178,165 C178,185 162,190 153,185 Z" 
                      fill="#0284c7" 
                      opacity={selectedOrgan === 'lungs' ? 0.9 : 0.65} 
                      className="cursor-pointer hover:opacity-90 transition-all"
                      onClick={() => setSelectedOrgan('lungs')}
                    />
                  </motion.g>
                </g>
              )}

              {/* DIGESTIVE ORGANS (Always interactive if clicked, represented by stomach) */}
              <g>
                {/* Stomach */}
                <path 
                  d="M142,190 C130,190 130,215 146,220 C156,220 162,205 152,200 Z" 
                  fill="#10b981" 
                  opacity={selectedOrgan === 'stomach' ? 0.9 : 0.25}
                  className="cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => setSelectedOrgan('stomach')}
                />
              </g>

              {/* CIRCULATORY LAYER */}
              {activeLayers.circulatory && (
                <g className="transition-opacity duration-300">
                  
                  {/* Major Arteries (Red) */}
                  <g stroke="#ef4444" strokeWidth="1.5" fill="none" opacity="0.8">
                    {/* Neck/Head */}
                    <path d="M150,140 L150,92 L140,70" />
                    <path d="M150,92 L160,70" />
                    {/* Arms */}
                    <path d="M150,140 C135,135 110,130 92,185 L76,245" />
                    <path d="M150,140 C165,135 190,130 208,185 L224,245" />
                    {/* Lower body / Legs */}
                    <path d="M150,140 L150,295 L135,325 L128,425 L122,525" />
                    <path d="M150,295 L165,325 L172,425 L178,525" />
                  </g>

                  {/* Major Veins (Blue) */}
                  <g stroke="#2563eb" strokeWidth="1.5" fill="none" opacity="0.8">
                    {/* Neck/Head */}
                    <path d="M147,140 L147,94 L137,72" />
                    <path d="M147,94 L157,72" />
                    {/* Arms */}
                    <path d="M147,140 C132,137 107,132 89,187 L73,247" />
                    <path d="M153,140 C168,137 193,132 211,187 L227,247" />
                    {/* Lower body / Legs */}
                    <path d="M147,140 L147,297 L132,327 L125,427 L119,527" />
                    <path d="M153,140 L153,293 L168,323 L175,423 L181,523" />
                  </g>

                  {/* Pulsing blood flow dots during Beat */}
                  {isBeating && (
                    <g fill="#f87171">
                      <motion.circle r="3" animate={{ cx: [150, 140], cy: [92, 70] }} transition={{ duration: 1.5, repeat: Infinity }} />
                      <motion.circle r="3" animate={{ cx: [150, 92], cy: [140, 185] }} transition={{ duration: 1.8, repeat: Infinity }} />
                      <motion.circle r="3" animate={{ cx: [150, 128], cy: [295, 425] }} transition={{ duration: 2, repeat: Infinity }} />
                    </g>
                  )}

                  {/* Heart */}
                  <motion.path 
                    d="M150,132 C146,124 136,124 136,132 C136,140 150,152 150,152 C150,152 164,140 164,132 C164,124 154,124 150,132 Z" 
                    fill="#e11d48"
                    animate={isBeating ? { scale: [1, 1.25, 0.95, 1.2, 1] } : { scale: 1 }}
                    transition={{ duration: 0.8, ease: 'easeInOut' }}
                    className="cursor-pointer origin-[150px_138px]"
                    onClick={() => {
                      setSelectedOrgan('heart');
                      triggerHeartbeat();
                    }}
                  />
                </g>
              )}

              {/* NERVOUS LAYER */}
              {activeLayers.nervous && (
                <g className="transition-opacity duration-300">
                  {/* Brain */}
                  <path 
                    d="M135,70 C135,53 165,53 165,70 C168,76 160,82 150,82 C140,82 132,76 135,70 Z" 
                    fill="#fbbf24"
                    opacity={selectedOrgan === 'brain' ? 0.95 : 0.75}
                    className="cursor-pointer hover:fill-yellow-300 transition-colors"
                    onClick={() => setSelectedOrgan('brain')}
                  />
                  
                  {/* Nerves branching out */}
                  <g stroke="#f59e0b" strokeWidth="1" fill="none" opacity="0.6">
                    {/* Arm Nerves */}
                    <path d="M150,105 L115,120 L92,185 L78,250" />
                    <path d="M150,105 L185,120 L208,185 L222,250" />
                    
                    {/* Torso Intercostal Nerves */}
                    <path d="M150,130 Q125,140 115,150" />
                    <path d="M150,130 Q175,140 185,150" />
                    <path d="M150,160 Q125,172 115,185" />
                    <path d="M150,160 Q175,172 185,185" />
                    <path d="M150,190 Q125,204 115,220" />
                    <path d="M150,190 Q175,204 185,220" />
                    
                    {/* Leg Sciatic Nerves */}
                    <path d="M150,285 L135,325 L128,425 L124,530" />
                    <path d="M150,285 L165,325 L172,425 L176,530" />
                  </g>

                  {/* Neural pulses flowing */}
                  {isSparking && (
                    <g fill="#ffffff">
                      <motion.circle r="2" animate={{ cx: [150, 115, 78], cy: [105, 120, 250] }} transition={{ duration: 1.2 }} />
                      <motion.circle r="2" animate={{ cx: [150, 135, 124], cy: [285, 325, 530] }} transition={{ duration: 1.5 }} />
                      <motion.circle r="2" animate={{ cx: [150, 185, 222], cy: [105, 120, 250] }} transition={{ duration: 1.2 }} />
                    </g>
                  )}
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* Right Details / Drawer Panel */}
        <div className="lg:col-span-4 flex flex-col bg-white dark:bg-slate-900/60 dark:backdrop-blur-md p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm min-h-[300px]">
          <AnimatePresence mode="wait">
            {currentOrganInfo ? (
              <motion.div
                key={selectedOrgan!}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="space-y-4 flex-1 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Badge & Title */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black bg-indigo-500/10 text-indigo-500 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      {currentOrganInfo.system}
                    </span>
                    <span className="text-xs font-mono text-slate-400 italic">
                      {currentOrganInfo.latinName}
                    </span>
                  </div>

                  <h2 className="text-xl font-black text-slate-950 dark:text-white">
                    {currentOrganInfo.name}
                  </h2>

                  <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed">
                    {currentOrganInfo.description}
                  </p>

                  {/* Functions List */}
                  <div className="space-y-1.5">
                    <h4 className="text-[10px] font-black text-slate-450 uppercase tracking-widest flex items-center gap-1">
                      <Activity className="h-3.5 w-3.5 text-indigo-500" /> Primary Functions
                    </h4>
                    <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1 pl-4 list-disc">
                      {currentOrganInfo.functions.map((func, i) => (
                        <li key={i}>{func}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Fascinating Facts */}
                  <div className={`p-3.5 rounded-xl border text-xs leading-relaxed space-y-2 ${currentOrganInfo.color}`}>
                    <h5 className="font-bold flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" /> Did You Know?
                    </h5>
                    <p className="italic text-[11px] opacity-90">
                      {currentOrganInfo.facts[0]}
                    </p>
                  </div>
                </div>

                {/* Reset button */}
                <button
                  onClick={() => setSelectedOrgan(null)}
                  className="w-full mt-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer text-center"
                >
                  Clear Selection
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4"
              >
                <div className="p-4 bg-indigo-500/10 rounded-full text-indigo-500 animate-pulse">
                  <Layers className="h-10 w-10" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Interactive Canvas</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                    Select a system layer on the left, then click highlighted organs on the model to view clinical fact sheets and trigger functional animations.
                  </p>
                </div>
                
                {/* Organ fast links */}
                <div className="grid grid-cols-2 gap-2 w-full pt-4">
                  {[
                    { id: 'brain', label: 'Brain', icon: <Brain className="h-3.5 w-3.5" /> },
                    { id: 'heart', label: 'Heart', icon: <Heart className="h-3.5 w-3.5" /> },
                    { id: 'lungs', label: 'Lungs', icon: <Wind className="h-3.5 w-3.5" /> },
                    { id: 'stomach', label: 'Stomach', icon: <Info className="h-3.5 w-3.5" /> },
                  ].map(org => (
                    <button
                      key={org.id}
                      onClick={() => setSelectedOrgan(org.id)}
                      className="flex items-center justify-center gap-1.5 p-2 bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                    >
                      {org.icon}
                      {org.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Static SEO container */}
      <div className="sr-only">
        <h2>Human Anatomical Systems Overview</h2>
        <section>
          <h3>Circulatory System</h3>
          <p>Operates using the muscular heart pump to distribute oxygen and nutrient-rich arterial blood throughout the network.</p>
        </section>
        <section>
          <h3>Nervous System</h3>
          <p>Coordinates mental and somatic responses, using the brain and spinal cord nerve highways to process electrical signals.</p>
        </section>
        <section>
          <h3>Respiratory System</h3>
          <p>Conducts gas exchange using the spongy lungs to capture oxygen molecules and exhaust metabolic carbon dioxide.</p>
        </section>
      </div>
    </div>
  );
}
