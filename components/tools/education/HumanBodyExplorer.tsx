'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  Zap,
  Flame,
  User,
  ArrowRight,
  Sparkle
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

interface ExerciseDetails {
  icon: string;
  name: string;
  calories: string;
  impact: Record<string, number>;
  primaryText: string;
}

const EXERCISE_DATA: Record<string, ExerciseDetails> = {
  HIIT: {
    icon: '🏃',
    name: 'HIIT Sprints',
    calories: '400 kcal',
    primaryText: 'Belly, Arms, Chest, Thighs',
    impact: { belly: 3, arms: 2, chest: 2, thighs: 2, face: 1 }
  },
  WALK: {
    icon: '🚶',
    name: 'Brisk Walk',
    calories: '150 kcal',
    primaryText: 'Thighs, Calves, Hips, Belly',
    impact: { thighs: 2, calves: 2, hips: 2, belly: 1 }
  },
  LIFT: {
    icon: '🏋️',
    name: 'Heavy Lifting',
    calories: '220 kcal',
    primaryText: 'Arms, Chest, Back, Glutes, Thighs',
    impact: { arms: 3, chest: 3, back: 3, glutes: 2, thighs: 2 }
  },
  YOGA: {
    icon: '🧘',
    name: 'Vinyasa Yoga',
    calories: '120 kcal',
    primaryText: 'Back, Belly (Core), Hips, Arms',
    impact: { back: 2, belly: 2, hips: 1, arms: 1 }
  },
  CYCLE: {
    icon: '🚴',
    name: 'Cycling',
    calories: '280 kcal',
    primaryText: 'Thighs, Calves, Glutes, Belly',
    impact: { thighs: 3, calves: 3, glutes: 2, belly: 2 }
  },
  SWIM: {
    icon: '🏊',
    name: 'Swimming',
    calories: '300 kcal',
    primaryText: 'Arms, Back, Chest, Belly, Thighs',
    impact: { arms: 3, back: 3, chest: 2, belly: 2, thighs: 1 }
  }
};

interface ZoneDetail {
  icon: string;
  name: string;
  fatGainStage: string;
  fatLossStage: string;
  whyStubborn: string;
  exercises: { name: string; type: 'Primary' | 'Secondary' | 'Supporting'; weeks: string }[];
  myth: string;
  truth: string;
  nextZone: { loss: string; gain: string };
}

const ZONE_DATA: Record<string, ZoneDetail> = {
  face: {
    icon: "😮",
    name: "Face & Neck",
    fatGainStage: "Stage 5 (Late gain — face puffs last)",
    fatLossStage: "Stage 1 (FIRST to slim down — usually in 2-3 weeks)",
    whyStubborn: "Face fat is subcutaneous and shallow — easiest to mobilize during a deficit.",
    exercises: [
      { name: "Any Cardio", type: "Primary", weeks: "2-3 weeks" },
      { name: "Hydration", type: "Secondary", weeks: "1 week" },
      { name: "Sleep 8hrs", type: "Supporting", weeks: "1-2 weeks" }
    ],
    myth: "Face fat means you're very obese",
    truth: "Even mild weight gain causes face puffiness due to water retention and thin skin.",
    nextZone: { loss: "arms", gain: "calves" }
  },
  chest: {
    icon: "🫁",
    name: "Chest",
    fatGainStage: "Stage 2-3 (Early gain in men, late in women)",
    fatLossStage: "Stage 3 (Mid-loss — notable chest definition appears)",
    whyStubborn: "Men store chest fat (moobs) hormonally. Women lose breast volume early in deficit.",
    exercises: [
      { name: "Bench Press", type: "Primary", weeks: "6-10 weeks" },
      { name: "Cable Flyes", type: "Secondary", weeks: "8-12 weeks" },
      { name: "Incline Push-ups", type: "Supporting", weeks: "8-12 weeks" }
    ],
    myth: "Chest exercises reduce chest fat in men",
    truth: "Gynecomastia and chest fat require hormonal balance + overall fat loss, not just chest exercises.",
    nextZone: { loss: "back", gain: "arms" }
  },
  belly: {
    icon: "🫃",
    name: "Belly",
    fatGainStage: "Stage 1 (First to gain in men)",
    fatLossStage: "Stage 6 (Last to lose — in both genders)",
    whyStubborn: "Visceral fat surrounds organs and is metabolically active but hormonally protected by cortisol.",
    exercises: [
      { name: "HIIT Sprints", type: "Primary", weeks: "8-12 weeks" },
      { name: "Plank Holds", type: "Secondary", weeks: "10-16 weeks" },
      { name: "Calorie Deficit", type: "Supporting", weeks: "Ongoing" }
    ],
    myth: "Doing crunches burns belly fat",
    truth: "Spot reduction is impossible. Belly fat only burns through total body calorie deficit.",
    nextZone: { loss: "hips", gain: "hips" }
  },
  arms: {
    icon: "💪",
    name: "Arms",
    fatGainStage: "Stage 3-4 (Mid-stage gain in arms)",
    fatLossStage: "Stage 2 (Arms slim early — very motivating!)",
    whyStubborn: "Upper arms have moderate fat cell density. Tricep area (back of arm) is stubborn in women.",
    exercises: [
      { name: "Push-ups", type: "Primary", weeks: "4-6 weeks" },
      { name: "Tricep Dips", type: "Primary", weeks: "4-6 weeks" },
      { name: "Overhead Press", type: "Secondary", weeks: "6-8 weeks" }
    ],
    myth: "Arm circles burn arm fat",
    truth: "Light movement burns negligible calories. Heavy compound lifts + deficit reduce arm fat.",
    nextZone: { loss: "chest", gain: "back" }
  },
  back: {
    icon: "🔙",
    name: "Upper Back",
    fatGainStage: "Stage 3-4 (mid-to-late gain)",
    fatLossStage: "Stage 3 (bra fat and back rolls reduce mid-journey)",
    whyStubborn: "Back fat sits over large muscle groups — responds well to strength training.",
    exercises: [
      { name: "Pull-ups", type: "Primary", weeks: "6-10 weeks" },
      { name: "Bent-over Rows", type: "Secondary", weeks: "6-10 weeks" },
      { name: "Face Pulls", type: "Supporting", weeks: "8-12 weeks" }
    ],
    myth: "Back exercises specifically burn back fat",
    truth: "Back exercises build lat muscle which improves posture and appearance, but fat burns systemically.",
    nextZone: { loss: "hips", gain: "face" }
  },
  hips: {
    icon: "🍑",
    name: "Hips & Flanks",
    fatGainStage: "Stage 1 in women (first!), Stage 2 in men",
    fatLossStage: "Stage 4-5 in women (very stubborn), Stage 2 in men",
    whyStubborn: "Hip fat is regulated by estrogen in women — evolutionary storage for pregnancy energy.",
    exercises: [
      { name: "Hip Thrusts", type: "Primary", weeks: "10-14 weeks" },
      { name: "Side Lunges", type: "Secondary", weeks: "10-14 weeks" },
      { name: "Long Cardio", type: "Supporting", weeks: "Ongoing" }
    ],
    myth: "Side bends remove love handle fat",
    truth: "Love handle fat requires full-body calorie deficit. Side bends only build oblique muscle underneath.",
    nextZone: { loss: "thighs", gain: "thighs" }
  },
  thighs: {
    icon: "🦵",
    name: "Thighs",
    fatGainStage: "Stage 1-2 in women, Stage 3 in men",
    fatLossStage: "Stage 4 in women (last zones), Stage 3 in men",
    whyStubborn: "Inner thigh fat is alpha-2 receptor dominant — these receptors resist fat mobilization.",
    exercises: [
      { name: "Squats", type: "Primary", weeks: "8-12 weeks" },
      { name: "Cycling", type: "Secondary", weeks: "8-12 weeks" },
      { name: "Leg Press", type: "Supporting", weeks: "10-14 weeks" }
    ],
    myth: "Inner thigh exercises burn thigh fat",
    truth: "Alpha-2 fat receptors in thighs resist burning until late in a sustained deficit.",
    nextZone: { loss: "glutes", gain: "calves" }
  },
  calves: {
    icon: "🦵",
    name: "Calves",
    fatGainStage: "Stage 5-6 (very late gain — only in severe obesity)",
    fatLossStage: "Stage 2-3 (calves slim relatively early)",
    whyStubborn: "Calves have low fat cell density normally — ankles swelling is often water retention.",
    exercises: [
      { name: "Jump Rope", type: "Primary", weeks: "4-6 weeks" },
      { name: "Calf Raises", type: "Secondary", weeks: "6-8 weeks" },
      { name: "Walking", type: "Supporting", weeks: "4-6 weeks" }
    ],
    myth: "Big calves mean fat calves",
    truth: "Calves are often genetically muscular. True calf fat is rare and only in high obesity stages.",
    nextZone: { loss: "thighs", gain: "belly" }
  },
  glutes: {
    icon: "🍑",
    name: "Glutes",
    fatGainStage: "Stage 2 in women, Stage 3 in men",
    fatLossStage: "Stage 5 in women, Stage 4 in men",
    whyStubborn: "Gluteal fat is the deepest subcutaneous fat layer — requires long-term deficit.",
    exercises: [
      { name: "Hip Thrusts", type: "Primary", weeks: "10-16 weeks" },
      { name: "Romanian Deadlift", type: "Secondary", weeks: "10-16 weeks" },
      { name: "Step-ups", type: "Supporting", weeks: "12-16 weeks" }
    ],
    myth: "You can grow glutes AND lose glute fat at the same time easily",
    truth: "Recomposition here is slow. Bulk then cut or cut then build is more efficient.",
    nextZone: { loss: "belly", gain: "back" }
  }
};

const HEATMAP_DATA = {
  'fat-gain': {
    male: {
      belly:  [0, 3, 5, 5, 5, 5],
      hips:   [0, 1, 3, 5, 5, 5],
      chest:  [0, 1, 2, 4, 5, 5],
      arms:   [0, 0, 2, 3, 4, 5],
      back:   [0, 0, 1, 3, 4, 5],
      thighs: [0, 0, 1, 2, 4, 5],
      face:   [0, 0, 1, 2, 3, 5],
      calves: [0, 0, 0, 1, 2, 4],
      glutes: [0, 1, 2, 3, 4, 5]
    },
    female: {
      hips:   [0, 3, 5, 5, 5, 5],
      thighs: [0, 3, 5, 5, 5, 5],
      glutes: [0, 2, 4, 5, 5, 5],
      belly:  [0, 1, 3, 5, 5, 5],
      chest:  [0, 1, 2, 3, 4, 5],
      arms:   [0, 0, 2, 3, 4, 5],
      back:   [0, 0, 1, 2, 4, 5],
      face:   [0, 0, 1, 2, 3, 4],
      calves: [0, 0, 0, 1, 2, 3]
    }
  },
  'fat-loss': {
    male: {
      belly:  [5, 5, 4, 3, 2, 0],
      hips:   [5, 4, 3, 2, 1, 0],
      face:   [3, 2, 1, 0, 0, 0],
      arms:   [4, 3, 2, 1, 0, 0],
      chest:  [4, 3, 2, 1, 0, 0],
      back:   [3, 2, 2, 1, 0, 0],
      thighs: [3, 3, 2, 2, 1, 0],
      glutes: [3, 3, 2, 2, 1, 0],
      calves: [2, 2, 1, 1, 0, 0]
    },
    female: {
      hips:   [5, 5, 5, 4, 3, 1],
      thighs: [5, 5, 4, 4, 3, 1],
      belly:  [5, 4, 3, 2, 1, 0],
      face:   [3, 2, 1, 0, 0, 0],
      arms:   [3, 2, 1, 1, 0, 0],
      glutes: [4, 4, 3, 3, 2, 1],
      chest:  [3, 2, 2, 1, 1, 0],
      back:   [2, 2, 1, 1, 0, 0],
      calves: [2, 1, 1, 0, 0, 0]
    }
  },
  'muscle-build': {
    male: {
      arms:   [0, 1, 3, 4, 5, 5],
      chest:  [0, 1, 2, 4, 5, 5],
      back:   [0, 0, 2, 3, 4, 5],
      thighs: [0, 1, 2, 3, 4, 5],
      glutes: [0, 0, 1, 2, 3, 5],
      belly:  [0, 0, 0, 1, 2, 3],
      hips:   [0, 0, 0, 0, 1, 2],
      face:   [0, 0, 0, 0, 0, 0],
      calves: [0, 0, 1, 2, 3, 4]
    },
    female: {
      glutes: [0, 2, 3, 4, 5, 5],
      thighs: [0, 1, 2, 3, 4, 5],
      belly:  [0, 0, 1, 2, 3, 4],
      arms:   [0, 0, 1, 2, 3, 5],
      back:   [0, 0, 1, 2, 3, 4],
      chest:  [0, 0, 1, 1, 2, 3],
      hips:   [0, 0, 0, 1, 2, 3],
      calves: [0, 0, 1, 2, 3, 4],
      face:   [0, 0, 0, 0, 0, 0]
    }
  },
  'recomp': {
    male: {
      belly:  [3, 2, 1, 0, 0, 0],
      hips:   [3, 2, 1, 0, 0, 0],
      face:   [2, 1, 0, 0, 0, 0],
      arms:   [1, 2, 3, 4, 5, 5],
      chest:  [1, 2, 3, 4, 5, 5],
      back:   [1, 2, 3, 4, 5, 5],
      thighs: [1, 2, 3, 4, 5, 5],
      glutes: [1, 2, 3, 4, 5, 5],
      calves: [0, 1, 2, 3, 4, 4]
    },
    female: {
      hips:   [4, 3, 2, 1, 0, 0],
      thighs: [4, 3, 2, 1, 0, 0],
      belly:  [3, 2, 1, 0, 0, 0],
      face:   [2, 1, 0, 0, 0, 0],
      arms:   [0, 1, 2, 3, 4, 5],
      glutes: [1, 2, 3, 4, 5, 5],
      chest:  [1, 1, 2, 2, 3, 3],
      back:   [0, 1, 2, 3, 4, 4],
      calves: [0, 1, 2, 3, 4, 4]
    }
  }
};

const getStageLabels = (mode: string) => {
  switch (mode) {
    case 'fat-gain':
      return ['Lean', 'Slight', 'Overweight', 'Obese', 'Severely Obese', 'Morbid'];
    case 'fat-loss':
      return ['Starting', 'Early Change', 'Noticeable', 'Significant', 'Near Goal', 'Lean & Fit'];
    case 'muscle-build':
      return ['Untrained', 'Beginner', 'Intermediate', 'Advanced', 'Athletic', 'Elite'];
    case 'recomp':
      return ['Soft', 'Toning', 'Defined', 'Cut', 'Shredded', 'Peak'];
    default:
      return ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Stage 6'];
  }
};

const MALE_BACKDROP = "M150,40 C175,40 185,55 185,75 C185,95 178,105 168,112 C168,112 188,118 200,122 C215,128 222,145 220,165 L242,260 C246,275 255,290 255,305 C255,315 245,318 238,308 L222,230 L220,320 C220,335 208,345 192,345 L190,440 L188,540 C187,555 194,562 195,570 C195,575 180,575 172,572 L165,490 L160,440 L150,370 L140,440 L135,490 L128,572 C120,575 105,575 105,570 C106,562 113,555 112,540 L110,440 L108,320 L92,308 C85,318 75,315 75,305 C75,290 84,275 88,260 L110,165 C108,145 115,128 130,122 C142,118 162,112 162,112 C152,105 145,95 145,75 C145,55 155,40 150,40 Z";

const FEMALE_BACKDROP = "M150,40 C173,40 183,55 183,75 C183,95 176,105 166,112 C166,112 183,118 193,122 C206,128 213,145 211,165 L235,260 C240,275 258,290 258,305 C258,318 243,322 236,312 L220,230 L223,320 C223,338 211,350 195,350 L190,440 L188,540 C187,555 194,562 195,570 C195,575 180,575 172,572 L165,490 L160,440 L150,370 L140,440 L135,490 L128,572 C120,575 105,575 105,570 C106,562 113,555 112,540 L110,440 L107,320 L80,312 C73,322 58,318 58,305 C58,290 76,275 81,260 L105,165 C103,145 110,128 123,122 C133,118 150,112 150,112 C140,105 133,95 133,75 C133,55 143,40 150,40 Z";

export default function HumanBodyExplorer() {
  // Simulator state
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [journeyMode, setJourneyMode] = useState<'fat-gain' | 'fat-loss' | 'muscle-build' | 'recomp'>('fat-loss');
  const [stage, setStage] = useState<number>(1);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  // Exercise simulator state
  const [activeExercise, setActiveExercise] = useState<string | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Ripple state
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  // Original System Control states
  const [activeLayers, setActiveLayers] = useState<Record<string, boolean>>({
    skeletal: false,
    muscular: false,
    circulatory: false,
    nervous: false,
    respiratory: false,
  });

  const [selectedOrgan, setSelectedOrgan] = useState<string | null>(null);
  const [hoveredOrgan, setHoveredOrgan] = useState<string | null>(null);
  const [isBeating, setIsBeating] = useState<boolean>(false);
  const [isSparking, setIsSparking] = useState<boolean>(false);
  const [breathStage, setBreathStage] = useState<'normal' | 'inhale' | 'exhale'>('normal');

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Handlers for organ controls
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

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now();
    setRipples((prev) => [...prev, { id, x, y }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 600);
  };

  // Run exercise simulator active state
  const handleExerciseClick = (exKey: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActiveExercise(exKey);
    timerRef.current = setTimeout(() => {
      setActiveExercise(null);
    }, 3000);
  };

  // Get zone details for fact card
  const activeZoneInfo = selectedZone ? ZONE_DATA[selectedZone] : null;
  const currentOrganInfo = selectedOrgan ? organData[selectedOrgan] : null;

  // Retrieve numerical level (0-5) for a zone
  const getZoneLevel = (zoneId: string) => {
    const genderMap = HEATMAP_DATA[journeyMode]?.[gender] as Record<string, number[]> | undefined;
    if (!genderMap) return 0;
    const levels = genderMap[zoneId];
    if (!levels) return 0;
    return levels[stage - 1] ?? 0;
  };

  // Determine styling color
  const getZoneColor = (zoneId: string, level: number) => {
    const isMuscleZone = journeyMode === 'muscle-build' || (journeyMode === 'recomp' && !['belly', 'hips', 'face'].includes(zoneId));
    if (isMuscleZone) {
      switch (level) {
        case 0: return '#1a1a2a'; // flat
        case 1: return '#2244aa'; // slight definition
        case 2: return '#3366dd'; // growing
        case 3: return '#5588ff'; // defined
        case 4: return '#ff8800'; // athletic
        case 5: return '#ff4400'; // peak, glowing orange
        default: return '#1a1a2a';
      }
    } else {
      switch (level) {
        case 0: return '#1a2a1a'; // lean, dark green
        case 1: return '#4a7c3f'; // light fat
        case 2: return '#f0a500'; // mild fat, yellow
        case 3: return '#e06000'; // moderate, orange
        case 4: return '#cc2200'; // high fat, dark red
        case 5: return '#ff0000'; // max fat, bright red
        default: return '#1a2a1a';
      }
    }
  };

  // Determine active animations or exercise glow overrides
  const getZoneClassName = (zoneId: string) => {
    let classes = 'transition-[fill,filter] duration-[600ms] cursor-pointer ';

    // 1. Check if exercise glow is active
    if (activeExercise) {
      const impactMap = EXERCISE_DATA[activeExercise]?.impact;
      if (impactMap && impactMap[zoneId]) {
        const val = impactMap[zoneId];
        if (val === 3) return classes + 'exercise-glow-3';
        if (val === 2) return classes + 'exercise-glow-2';
        if (val === 1) return classes + 'exercise-glow-1';
      }
    }

    // 2. Check if selected
    if (selectedZone === zoneId) {
      classes += 'stroke-white stroke-2 stroke-dasharray ';
    } else if (hoveredZone === zoneId) {
      classes += 'stroke-white/70 stroke-1.5 ';
    } else {
      classes += 'stroke-slate-800/60 stroke-0.5 ';
    }

    // 3. Peak animations
    const level = getZoneLevel(zoneId);
    if (level === 5) {
      const isMuscleZone = journeyMode === 'muscle-build' || (journeyMode === 'recomp' && !['belly', 'hips', 'face'].includes(zoneId));
      if (isMuscleZone) {
        classes += ' glow-muscle';
      } else {
        classes += ' pulse-fat';
      }
    }

    return classes;
  };

  // Help position tooltips
  const getTooltipCoordinates = () => {
    if (hoveredOrgan) {
      switch (hoveredOrgan) {
        case 'brain': return { top: '8%', left: '50%' };
        case 'heart': return { top: '23%', left: '50%' };
        case 'lungs': return { top: '28%', left: '50%' };
        case 'spine': return { top: '35%', left: '50%' };
        case 'stomach': return { top: '40%', left: '50%' };
        case 'pelvis': return { top: '53%', left: '50%' };
      }
    }
    if (hoveredZone) {
      switch (hoveredZone) {
        case 'face': return { top: '8%', left: '50%' };
        case 'chest': return { top: '20%', left: '50%' };
        case 'belly': return { top: '33%', left: '50%' };
        case 'hips': return { top: '46%', left: '50%' };
        case 'arms': return { top: '28%', left: '20%' };
        case 'thighs': return { top: '63%', left: '50%' };
        case 'calves': return { top: '80%', left: '50%' };
        case 'back': return { top: '23%', left: '20%' };
        case 'glutes': return { top: '50%', left: '20%' };
      }
    }
    return { top: '20%', left: '50%' };
  };

  const getActiveZoneStatusBadge = (zoneId: string, level: number) => {
    const isMuscleZone = journeyMode === 'muscle-build' || (journeyMode === 'recomp' && !['belly', 'hips', 'face'].includes(zoneId));
    if (isMuscleZone) {
      if (level >= 4) return { label: 'PEAK MUSCLE', style: 'bg-orange-500/10 text-orange-500 border border-orange-500/30' };
      if (level >= 2) return { label: 'DEFINED', style: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30' };
      return { label: 'UNTRAINED', style: 'bg-slate-500/10 text-slate-400 border border-slate-700/30' };
    } else {
      if (level >= 4) return { label: 'HIGH FAT STORAGE', style: 'bg-rose-500/10 text-rose-500 border border-rose-500/30' };
      if (level >= 2) return { label: 'MILD FAT STORAGE', style: 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/30' };
      return { label: 'LEAN & FIT', style: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' };
    }
  };

  const isSystemActive = Object.values(activeLayers).some(Boolean);

  return (
    <div className="space-y-6 bg-[#0a0a0f] text-slate-200 p-6 rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden">
      
      {/* Dynamic inline stylesheets for neon glows and pulses */}
      <style>{`
        @keyframes fatPulse {
          0%, 100% { filter: drop-shadow(0 0 4px #ff0000); transform: scale(1); }
          50% { filter: drop-shadow(0 0 12px #ff4444); transform: scale(1.025); }
        }
        @keyframes muscleGlow {
          0%, 100% { filter: drop-shadow(0 0 4px #ff4400); }
          50% { filter: drop-shadow(0 0 14px #ff8800); }
        }
        @keyframes exerciseGlow3 {
          0%, 100% { filter: drop-shadow(0 0 4px #00ff88); fill: #00ff88; fill-opacity: 0.8; }
          50% { filter: drop-shadow(0 0 16px #00ffaa); fill: #05ff95; fill-opacity: 0.9; }
        }
        @keyframes exerciseGlow2 {
          0%, 100% { filter: drop-shadow(0 0 2px #00ff88); fill: #00dd77; fill-opacity: 0.6; }
          50% { filter: drop-shadow(0 0 10px #00ffa0); fill: #05f085; fill-opacity: 0.8; }
        }
        @keyframes exerciseGlow1 {
          0%, 100% { filter: drop-shadow(0 0 1px #00ff88); fill: #00bb66; fill-opacity: 0.4; }
          50% { filter: drop-shadow(0 0 5px #00ff88); fill: #05d075; fill-opacity: 0.6; }
        }
        .pulse-fat {
          animation: fatPulse 1.5s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .glow-muscle {
          animation: muscleGlow 1.5s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .exercise-glow-3 {
          animation: exerciseGlow3 0.8s ease-in-out infinite !important;
        }
        .exercise-glow-2 {
          animation: exerciseGlow2 1.2s ease-in-out infinite !important;
        }
        .exercise-glow-1 {
          animation: exerciseGlow1 1.6s ease-in-out infinite !important;
        }
        .stroke-dasharray {
          stroke-dasharray: 4 2;
          animation: dashMove 1s linear infinite;
        }
        @keyframes dashMove {
          to { stroke-dashoffset: -6; }
        }
        @keyframes rippleEffect {
          0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(4); opacity: 0; }
        }
        .click-ripple {
          position: absolute;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.4);
          pointer-events: none;
          animation: rippleEffect 0.6s ease-out;
          width: 40px;
          height: 40px;
        }
      `}</style>

      {/* Header */}
      <div className="text-center max-w-xl mx-auto space-y-2 pb-2">
        <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
          <Dna className="h-6 w-6 text-[#00ff88] animate-pulse" />
          Body Composition & Journey Simulator
        </h1>
        <p className="text-xs text-slate-400">
          Simulate fat storage distribution, muscle gains, and exercise impacts across gender templates.
        </p>
      </div>

      {/* 3-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* LEFT PANEL: Journeys, Gender, Systems controls */}
        <div className="col-span-1 lg:col-span-3 flex flex-col gap-5 bg-[#111118] p-5 rounded-2xl border border-slate-800 shadow-lg justify-between overflow-x-auto lg:overflow-visible">
          
          <div className="space-y-4 min-w-[180px] lg:min-w-0">
            
            {/* Gender Toggle */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Gender Shape Profile</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'male', label: 'Male', icon: '👨' },
                  { id: 'female', label: 'Female', icon: '👩' }
                ].map(g => (
                  <button
                    key={g.id}
                    onClick={() => {
                      setGender(g.id as any);
                      setSelectedZone(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      gender === g.id
                        ? 'bg-slate-850 text-white border-slate-600 shadow-md'
                        : 'bg-transparent border-slate-800 text-slate-400 hover:text-slate-350 hover:bg-slate-900/40'
                    }`}
                  >
                    <span>{g.icon}</span>
                    <span>{g.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Journey Modes Selector */}
            <div className="space-y-1.5 border-t border-slate-800/80 pt-3.5">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Journey Mode</span>
              <div className="flex flex-col gap-1.5">
                {[
                  { id: 'fat-gain', label: 'Fat Gain', icon: '🔴', color: 'hover:border-rose-905/60' },
                  { id: 'fat-loss', label: 'Fat Loss', icon: '🟢', color: 'hover:border-emerald-900/60' },
                  { id: 'muscle-build', label: 'Muscle Build', icon: '💪', color: 'hover:border-amber-905/60' },
                  { id: 'recomp', label: 'Recomposition', icon: '🔄', color: 'hover:border-indigo-900/60' }
                ].map(mode => {
                  const isActive = journeyMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      onClick={() => {
                        setJourneyMode(mode.id as any);
                        setSelectedZone(null);
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl border transition text-left cursor-pointer ${
                        isActive
                          ? 'bg-slate-850 border-slate-600 text-white font-bold shadow-md'
                          : `bg-transparent border-slate-800 text-slate-400 ${mode.color} hover:bg-slate-900/40`
                      }`}
                    >
                      <span className="text-xs">{mode.icon}</span>
                      <span className="text-xs">{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* System Toggles */}
            <div className="space-y-1.5 border-t border-slate-800/80 pt-3.5">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">System Layers (X-Ray Overlay)</span>
              <div className="space-y-1">
                {[
                  { id: 'skeletal', label: 'Skeletal', icon: <Bone className="h-3.5 w-3.5" />, color: 'text-slate-400' },
                  { id: 'muscular', label: 'Muscular', icon: <Activity className="h-3.5 w-3.5" />, color: 'text-orange-500' },
                  { id: 'circulatory', label: 'Circulatory', icon: <Heart className="h-3.5 w-3.5" />, color: 'text-rose-500' },
                  { id: 'nervous', label: 'Nervous', icon: <Sparkles className="h-3.5 w-3.5" />, color: 'text-yellow-400' },
                  { id: 'respiratory', label: 'Respiratory', icon: <Wind className="h-3.5 w-3.5" />, color: 'text-sky-400' },
                ].map(layer => {
                  const isActive = activeLayers[layer.id];
                  return (
                    <button
                      key={layer.id}
                      onClick={() => toggleLayer(layer.id)}
                      className={`w-full flex items-center justify-between p-1.5 rounded-lg border transition text-left cursor-pointer ${
                        isActive 
                          ? 'bg-slate-900 border-slate-700 shadow-inner font-semibold' 
                          : 'bg-transparent border-slate-800/40 opacity-55 hover:opacity-85'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className={`${layer.color} ${isActive ? 'scale-105' : ''} transition-transform`}>
                          {layer.icon}
                        </span>
                        <span className="text-[10px] text-slate-350">{layer.label}</span>
                      </div>
                      <div className={`h-2.5 w-5 rounded-full p-0.5 transition-colors duration-200 ${isActive ? 'bg-[#00ff88]' : 'bg-slate-800'}`}>
                        <div className={`h-1.5 w-1.5 rounded-full bg-slate-950 transition-transform duration-200 ${isActive ? 'translate-x-2' : 'translate-x-0'}`} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Organs Simulator Actions */}
          {isSystemActive && (
            <div className="pt-3 border-t border-slate-800 space-y-1.5 min-w-[180px] lg:min-w-0">
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">Anatomy Simulations</span>
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={triggerHeartbeat}
                  disabled={isBeating || !activeLayers.circulatory}
                  className={`flex flex-col items-center gap-0.5 p-1 rounded-lg border text-[8px] font-bold cursor-pointer transition-all ${
                    activeLayers.circulatory 
                      ? 'bg-rose-950/20 border-rose-800/40 text-rose-450 hover:bg-rose-900/30' 
                      : 'bg-slate-950/30 border-transparent text-slate-655 cursor-not-allowed'
                  }`}
                  title="Pulse Blood Flow"
                >
                  <Heart className={`h-3 w-3 ${isBeating ? 'animate-bounce text-rose-500' : ''}`} />
                  <span>Pulse</span>
                </button>

                <button
                  onClick={triggerNeuralImpulse}
                  disabled={isSparking || !activeLayers.nervous}
                  className={`flex flex-col items-center gap-0.5 p-1 rounded-lg border text-[8px] font-bold cursor-pointer transition-all ${
                    activeLayers.nervous 
                      ? 'bg-amber-955/20 border-amber-800/40 text-amber-455 hover:bg-amber-900/30' 
                      : 'bg-slate-955/30 border-transparent text-slate-655 cursor-not-allowed'
                  }`}
                  title="Fire Neurons"
                >
                  <Zap className={`h-3 w-3 ${isSparking ? 'animate-pulse text-amber-400' : ''}`} />
                  <span>Nerves</span>
                </button>

                <button
                  onClick={triggerBreath}
                  disabled={breathStage !== 'normal' || !activeLayers.respiratory}
                  className={`flex flex-col items-center gap-0.5 p-1 rounded-lg border text-[8px] font-bold cursor-pointer transition-all ${
                    activeLayers.respiratory 
                      ? 'bg-sky-955/20 border-sky-800/40 text-sky-400 hover:bg-sky-900/30' 
                      : 'bg-slate-955/30 border-transparent text-slate-655 cursor-not-allowed'
                  }`}
                  title="Run Breath Cycle"
                >
                  <Wind className={`h-3 w-3 ${breathStage !== 'normal' ? 'animate-pulse text-sky-400' : ''}`} />
                  <span>Breath</span>
                </button>
              </div>
            </div>
          )}

        </div>

        {/* CENTER PANEL: Animated SVG body canvas */}
        <div className="col-span-1 lg:col-span-5 flex flex-col items-center justify-center bg-[#111118] p-6 rounded-2xl border border-slate-800 shadow-lg relative min-h-[500px]">
          
          {/* Tooltip overlaid on body canvas */}
          {activeExercise && (
            <div className="absolute top-12 left-1/2 -translate-x-1/2 bg-slate-900/90 border border-[#00ff88]/30 px-3 py-1.5 rounded-full text-[10px] text-white flex items-center gap-1.5 shadow-lg shadow-[#00ff88]/10 animate-fade-in z-20 w-[90%] max-w-[280px]">
              <span className="text-[#00ff88] animate-pulse">🔥</span>
              <span className="truncate">
                Burns ~{EXERCISE_DATA[activeExercise].calories}/30m | Primary: {EXERCISE_DATA[activeExercise].primaryText}
              </span>
            </div>
          )}

          <div className="w-full max-w-[270px] aspect-[1/2] relative select-none">
            <svg 
              viewBox="0 0 300 600" 
              className="w-full h-full drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]"
              onClick={handleSvgClick}
            >
              {/* Silhouette Backdrop (Male vs Female shape template paths) */}
              <path 
                d={gender === 'male' ? MALE_BACKDROP : FEMALE_BACKDROP} 
                fill="#151520" 
                stroke="#1f2937"
                strokeWidth="1.5"
              />

              {/* clickable heat map zones (layered BELOW organ layer, z-index=1) */}
              <g id="heatmap-zones" opacity={isSystemActive ? 0.6 : 1.0}>
                
                {/* 1. Face & Neck */}
                <path
                  id="zone-face"
                  d="M136,75 C136,55 164,55 164,75 C164,90 158,98 155,102 L155,114 L145,114 L145,102 C142,98 136,90 136,75 Z"
                  fill={getZoneColor('face', getZoneLevel('face'))}
                  className={getZoneClassName('face')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('face');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('face')}
                  onMouseLeave={() => setHoveredZone(null)}
                />

                {/* 2. Chest */}
                <path
                  id="zone-chest"
                  d="M120,126 C135,124 165,124 180,126 C190,132 195,145 192,165 L190,175 L110,175 L108,165 C105,145 110,132 120,126 Z"
                  fill={getZoneColor('chest', getZoneLevel('chest'))}
                  className={getZoneClassName('chest')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('chest');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('chest')}
                  onMouseLeave={() => setHoveredZone(null)}
                />

                {/* 3. Belly */}
                <path
                  id="zone-belly"
                  d="M110,175 L190,175 L187,215 L183,248 L117,248 L113,215 Z"
                  fill={getZoneColor('belly', getZoneLevel('belly'))}
                  className={getZoneClassName('belly')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('belly');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('belly')}
                  onMouseLeave={() => setHoveredZone(null)}
                />

                {/* 4. Hips */}
                <path
                  id="zone-hips"
                  d="M117,248 L183,248 L186,280 L176,320 L124,320 L114,280 Z"
                  fill={getZoneColor('hips', getZoneLevel('hips'))}
                  className={getZoneClassName('hips')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('hips');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('hips')}
                  onMouseLeave={() => setHoveredZone(null)}
                />

                {/* 5. Arms (drawn left & right) */}
                <path
                  id="zone-arms-left"
                  d="M108,126 L92,165 L88,260 C85,275 75,290 75,305 C75,315 85,318 92,308 L108,230 L110,165 Z"
                  fill={getZoneColor('arms', getZoneLevel('arms'))}
                  className={getZoneClassName('arms')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('arms');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('arms')}
                  onMouseLeave={() => setHoveredZone(null)}
                />
                <path
                  id="zone-arms-right"
                  d="M192,126 L208,165 L212,260 C215,275 225,290 225,305 C225,315 215,318 208,308 L192,230 L190,165 Z"
                  fill={getZoneColor('arms', getZoneLevel('arms'))}
                  className={getZoneClassName('arms')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('arms');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('arms')}
                  onMouseLeave={() => setHoveredZone(null)}
                />

                {/* 6. Thighs */}
                <path
                  id="zone-thighs-left"
                  d="M124,320 L150,320 L146,370 L140,440 L114,440 L118,370 Z"
                  fill={getZoneColor('thighs', getZoneLevel('thighs'))}
                  className={getZoneClassName('thighs')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('thighs');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('thighs')}
                  onMouseLeave={() => setHoveredZone(null)}
                />
                <path
                  id="zone-thighs-right"
                  d="M150,320 L176,320 L182,370 L186,440 L160,440 L154,370 Z"
                  fill={getZoneColor('thighs', getZoneLevel('thighs'))}
                  className={getZoneClassName('thighs')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('thighs');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('thighs')}
                  onMouseLeave={() => setHoveredZone(null)}
                />

                {/* 7. Calves */}
                <path
                  id="zone-calves-left"
                  d="M114,440 L140,440 L135,490 L128,572 C120,575 105,575 105,570 C106,562 113,555 112,540 L110,440 Z"
                  fill={getZoneColor('calves', getZoneLevel('calves'))}
                  className={getZoneClassName('calves')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('calves');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('calves')}
                  onMouseLeave={() => setHoveredZone(null)}
                />
                <path
                  id="zone-calves-right"
                  d="M160,440 L186,440 L188,540 C187,555 194,562 195,570 C195,575 180,575 172,572 L165,490 Z"
                  fill={getZoneColor('calves', getZoneLevel('calves'))}
                  className={getZoneClassName('calves')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('calves');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('calves')}
                  onMouseLeave={() => setHoveredZone(null)}
                />

                {/* 8. Upper Back (Indicator Badge next to shoulders) */}
                <g 
                  id="zone-badge-back"
                  className="cursor-pointer group"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('back');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('back')}
                  onMouseLeave={() => setHoveredZone(null)}
                >
                  <line x1="60" y1="140" x2="135" y2="140" stroke="#4b5563" strokeWidth="1" strokeDasharray="2 2" className="group-hover:stroke-white transition-colors" />
                  <circle 
                    cx="60" 
                    cy="140" 
                    r="9" 
                    fill={getZoneColor('back', getZoneLevel('back'))} 
                    className={`transition-colors duration-[600ms] stroke-2 ${selectedZone === 'back' ? 'stroke-white' : 'stroke-slate-800'}`}
                  />
                  <text x="45" y="143" fill="#9ca3af" fontSize="9" fontWeight="bold" textAnchor="end" className="group-hover:fill-white transition-colors uppercase tracking-wider font-sans">Upper Back</text>
                </g>

                {/* 9. Glutes (Indicator Badge next to hips) */}
                <g 
                  id="zone-badge-glutes"
                  className="cursor-pointer group"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZone('glutes');
                    setSelectedOrgan(null);
                  }}
                  onMouseEnter={() => setHoveredZone('glutes')}
                  onMouseLeave={() => setHoveredZone(null)}
                >
                  <line x1="60" y1="300" x2="132" y2="310" stroke="#4b5563" strokeWidth="1" strokeDasharray="2 2" className="group-hover:stroke-white transition-colors" />
                  <circle 
                    cx="60" 
                    cy="300" 
                    r="9" 
                    fill={getZoneColor('glutes', getZoneLevel('glutes'))} 
                    className={`transition-colors duration-[600ms] stroke-2 ${selectedZone === 'glutes' ? 'stroke-white' : 'stroke-slate-800'}`}
                  />
                  <text x="45" y="303" fill="#9ca3af" fontSize="9" fontWeight="bold" textAnchor="end" className="group-hover:fill-white transition-colors uppercase tracking-wider font-sans">Glutes</text>
                </g>

              </g>

              {/* SKELETAL LAYER (Renders on top of zones, z-index=2) */}
              {activeLayers.skeletal && (
                <g className="transition-opacity duration-300 pointer-events-none">
                  {/* Skull */}
                  <ellipse cx="150" cy="72" rx="18" ry="20" fill="none" stroke="#e2e8f0" strokeWidth="2.5" />
                  <path d="M138,82 L150,90 L162,82" fill="none" stroke="#e2e8f0" strokeWidth="2.5" />
                  
                  {/* Spine */}
                  <path 
                    d="M150,92 L150,290" 
                    stroke={selectedOrgan === 'spine' ? '#fbbf24' : '#e2e8f0'} 
                    strokeWidth="5" 
                    strokeDasharray="4 2"
                    className="pointer-events-auto cursor-pointer hover:stroke-yellow-400 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedOrgan('spine');
                      setSelectedZone(null);
                    }}
                    onMouseEnter={() => setHoveredOrgan('spine')}
                    onMouseLeave={() => setHoveredOrgan(null)}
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
                    className="pointer-events-auto cursor-pointer hover:stroke-indigo-400 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedOrgan('pelvis');
                      setSelectedZone(null);
                    }}
                    onMouseEnter={() => setHoveredOrgan('pelvis')}
                    onMouseLeave={() => setHoveredOrgan(null)}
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
                <g className="transition-opacity duration-300 pointer-events-none">
                  <path d="M118,126 C132,126 148,131 148,155 C135,155 118,144 118,126 Z" fill="#f43f5e" opacity="0.55" />
                  <path d="M182,126 C168,126 152,131 152,155 C165,155 182,144 182,126 Z" fill="#f43f5e" opacity="0.55" />
                  
                  <g fill="#f43f5e" opacity="0.6">
                    <rect x="135" y="170" width="13" height="11" rx="2" />
                    <rect x="152" y="170" width="13" height="11" rx="2" />
                    <rect x="135" y="185" width="13" height="11" rx="2" />
                    <rect x="152" y="185" width="13" height="11" rx="2" />
                    <rect x="135" y="200" width="13" height="11" rx="2" />
                    <rect x="152" y="200" width="13" height="11" rx="2" />
                  </g>

                  <path d="M102,120 Q116,112 120,135 Q110,135 102,120" fill="#e11d48" opacity="0.6" />
                  <path d="M198,120 Q184,112 180,135 Q190,135 198,120" fill="#e11d48" opacity="0.6" />

                  <path d="M112,138 L95,190 L98,198 L116,145 Z" fill="#e11d48" opacity="0.5" />
                  <path d="M188,138 L205,190 L202,198 L184,145 Z" fill="#e11d48" opacity="0.5" />

                  <path d="M128,335 L120,415 C132,418 140,415 142,400 L144,340 Z" fill="#f43f5e" opacity="0.6" />
                  <path d="M172,335 L180,415 C168,418 160,415 158,400 L156,340 Z" fill="#f43f5e" opacity="0.6" />
                </g>
              )}

              {/* RESPIRATORY LAYER */}
              {activeLayers.respiratory && (
                <g className="transition-opacity duration-300">
                  <path d="M150,92 L150,126" stroke="#94a3b8" strokeWidth="2.5" fill="none" className="pointer-events-none" />
                  
                  <motion.g
                    animate={breathStage === 'inhale' ? { scale: 1.12, x: -2.5, y: -1 } : breathStage === 'exhale' ? { scale: 0.96, x: 0.8, y: 0.8 } : { scale: 1 }}
                    transition={{ duration: 1.5, ease: 'easeInOut' }}
                    className="origin-[150px_145px]"
                  >
                    {/* Left lung */}
                    <path 
                      d="M147,126 C138,126 122,135 122,165 C122,185 138,190 147,185 Z" 
                      fill="#0284c7" 
                      opacity={selectedOrgan === 'lungs' ? 0.9 : 0.65} 
                      className="cursor-pointer hover:opacity-95 transition-all"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedOrgan('lungs');
                        setSelectedZone(null);
                      }}
                      onMouseEnter={() => setHoveredOrgan('lungs')}
                      onMouseLeave={() => setHoveredOrgan(null)}
                    />
                    {/* Right lung */}
                    <path 
                      d="M153,126 C162,126 178,135 178,165 C178,185 162,190 153,185 Z" 
                      fill="#0284c7" 
                      opacity={selectedOrgan === 'lungs' ? 0.9 : 0.65} 
                      className="cursor-pointer hover:opacity-95 transition-all"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedOrgan('lungs');
                        setSelectedZone(null);
                      }}
                      onMouseEnter={() => setHoveredOrgan('lungs')}
                      onMouseLeave={() => setHoveredOrgan(null)}
                    />
                  </motion.g>
                </g>
              )}

              {/* DIGESTIVE LAYER */}
              <g>
                <path 
                  d="M142,190 C130,190 130,215 146,220 C156,220 162,205 152,200 Z" 
                  fill="#10b981" 
                  opacity={selectedOrgan === 'stomach' ? 0.9 : activeLayers.respiratory || activeLayers.circulatory ? 0.25 : 0.05}
                  className="cursor-pointer hover:opacity-95 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedOrgan('stomach');
                    setSelectedZone(null);
                  }}
                  onMouseEnter={() => setHoveredOrgan('stomach')}
                  onMouseLeave={() => setHoveredOrgan(null)}
                />
              </g>

              {/* CIRCULATORY LAYER */}
              {activeLayers.circulatory && (
                <g className="transition-opacity duration-300 pointer-events-none">
                  
                  <g stroke="#ef4444" strokeWidth="1.2" fill="none" opacity="0.75">
                    <path d="M150,140 L150,92 L140,70" />
                    <path d="M150,92 L160,70" />
                    <path d="M150,140 C135,135 110,130 92,185 L76,245" />
                    <path d="M150,140 C165,135 190,130 208,185 L224,245" />
                    <path d="M150,140 L150,295 L135,325 L128,425 L122,525" />
                    <path d="M150,295 L165,325 L172,425 L178,525" />
                  </g>

                  <g stroke="#2563eb" strokeWidth="1.2" fill="none" opacity="0.75">
                    <path d="M147,140 L147,94 L137,72" />
                    <path d="M147,94 L157,72" />
                    <path d="M147,140 C132,137 107,132 89,187 L73,247" />
                    <path d="M153,140 C168,137 193,132 211,187 L227,247" />
                    <path d="M147,140 L147,297 L132,327 L125,427 L119,527" />
                    <path d="M153,140 L153,293 L168,323 L175,423 L181,523" />
                  </g>

                  {isBeating && (
                    <g fill="#f87171">
                      <motion.circle r="2" animate={{ cx: [150, 140], cy: [92, 70] }} transition={{ duration: 1.5, repeat: Infinity }} />
                      <motion.circle r="2" animate={{ cx: [150, 92], cy: [140, 185] }} transition={{ duration: 1.8, repeat: Infinity }} />
                      <motion.circle r="2" animate={{ cx: [150, 128], cy: [295, 425] }} transition={{ duration: 2, repeat: Infinity }} />
                    </g>
                  )}

                  {/* Heart */}
                  <motion.path 
                    d="M150,132 C146,124 136,124 136,132 C136,140 150,152 150,152 C150,152 164,140 164,132 C164,124 154,124 150,132 Z" 
                    fill="#e11d48"
                    animate={isBeating ? { scale: [1, 1.2, 0.95, 1.15, 1] } : { scale: 1 }}
                    transition={{ duration: 0.8, ease: 'easeInOut' }}
                    className="pointer-events-auto cursor-pointer origin-[150px_138px]"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedOrgan('heart');
                      setSelectedZone(null);
                      triggerHeartbeat();
                    }}
                    onMouseEnter={() => setHoveredOrgan('heart')}
                    onMouseLeave={() => setHoveredOrgan(null)}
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
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedOrgan('brain');
                      setSelectedZone(null);
                    }}
                    onMouseEnter={() => setHoveredOrgan('brain')}
                    onMouseLeave={() => setHoveredOrgan(null)}
                  />
                  
                  <g stroke="#f59e0b" strokeWidth="0.8" fill="none" opacity="0.55" className="pointer-events-none">
                    <path d="M150,105 L115,120 L92,185 L78,250" />
                    <path d="M150,105 L185,120 L208,185 L222,250" />
                    <path d="M150,130 Q125,140 115,150" />
                    <path d="M150,130 Q175,140 185,150" />
                    <path d="M150,160 Q125,172 115,185" />
                    <path d="M150,160 Q175,172 185,185" />
                    <path d="M150,190 Q125,204 115,220" />
                    <path d="M150,190 Q175,204 185,220" />
                    <path d="M150,285 L135,325 L128,425 L124,530" />
                    <path d="M150,285 L165,325 L172,425 L176,530" />
                  </g>

                  {isSparking && (
                    <g fill="#ffffff">
                      <motion.circle r="1.5" animate={{ cx: [150, 115, 78], cy: [105, 120, 250] }} transition={{ duration: 1.2 }} />
                      <motion.circle r="1.5" animate={{ cx: [150, 135, 124], cy: [285, 325, 530] }} transition={{ duration: 1.5 }} />
                      <motion.circle r="1.5" animate={{ cx: [150, 185, 222], cy: [105, 120, 250] }} transition={{ duration: 1.2 }} />
                    </g>
                  )}
                </g>
              )}

            </svg>

            {/* Ripple Animation Markers */}
            {ripples.map((ripple) => (
              <span
                key={ripple.id}
                className="click-ripple"
                style={{
                  left: ripple.x,
                  top: ripple.y,
                }}
              />
            ))}

            {/* Tooltip on hover */}
            <AnimatePresence>
              {(hoveredZone || hoveredOrgan) && (
                <motion.div
                  initial={{ opacity: 0, y: 5, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 5, scale: 0.95 }}
                  transition={{ duration: 0.12 }}
                  className="absolute z-30 bg-[#111118]/95 text-white border border-slate-700/80 shadow-2xl px-3 py-2 rounded-xl text-left pointer-events-none w-48 backdrop-blur-md"
                  style={{
                    transform: 'translateX(-50%)',
                    ...getTooltipCoordinates(),
                  }}
                >
                  {hoveredOrgan ? (
                    <div>
                      <div className="flex items-center justify-between border-b border-slate-800 pb-1 mb-1">
                        <span className="text-[8px] font-black text-[#00ff88] uppercase tracking-wider font-sans">
                          {organData[hoveredOrgan].system}
                        </span>
                        <span className="text-[8px] text-slate-400 font-mono italic">
                          {organData[hoveredOrgan].latinName}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white font-sans">
                        {organData[hoveredOrgan].name}
                      </h4>
                      <p className="text-[9px] text-slate-350 leading-relaxed mt-0.5 font-sans">
                        {organData[hoveredOrgan].description.slice(0, 80)}...
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between border-b border-slate-800 pb-1 mb-1 font-sans">
                        <span className="text-[8px] font-black text-[#00ff88] uppercase tracking-wider">
                          Composition Zone
                        </span>
                        <span className="text-[9px] text-slate-400 font-black">
                          Level {getZoneLevel(hoveredZone!)}/5
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white flex items-center gap-1 font-sans">
                        <span>{ZONE_DATA[hoveredZone!].icon}</span>
                        <span>{ZONE_DATA[hoveredZone!].name}</span>
                      </h4>
                      <p className="text-[9px] text-slate-350 mt-0.5 leading-snug font-sans">
                        {ZONE_DATA[hoveredZone!].whyStubborn.slice(0, 75)}...
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>

        {/* RIGHT PANEL: Details fact sheet (Collapses into 70vh sheet on mobile) */}
        <div className={`
          fixed bottom-0 left-0 right-0 h-[70vh] bg-[#111118] border-t border-slate-800 z-40 rounded-t-3xl p-5 shadow-2xl transition-transform duration-300 ease-out overflow-y-auto
          lg:static lg:h-auto lg:z-0 lg:border-t-0 lg:rounded-t-none lg:p-5 lg:col-span-4 lg:flex lg:flex-col lg:translate-y-0
          ${(selectedZone || selectedOrgan) ? 'translate-y-0' : 'translate-y-full lg:translate-y-0'}
        `}>
          {/* Drag handle line indicator for mobile screens */}
          <div className="w-12 h-1 bg-slate-800 rounded-full mx-auto mb-4 lg:hidden" />
          
          {/* Mobile Sheet Close button */}
          <button 
            onClick={() => { setSelectedZone(null); setSelectedOrgan(null); }}
            className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 lg:hidden transition cursor-pointer"
            aria-label="Close details"
          >
            <span className="text-xs">✕</span>
          </button>

          <AnimatePresence mode="wait">
            {activeZoneInfo ? (
              <motion.div
                key={selectedZone!}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="space-y-4 flex-grow flex flex-col justify-between"
              >
                <div className="space-y-3.5">
                  
                  {/* Title & Badge */}
                  <div className="flex items-center justify-between pr-6 lg:pr-0">
                    <h3 className="text-base font-black text-white flex items-center gap-2 font-sans">
                      <span>{activeZoneInfo.icon}</span>
                      <span>{activeZoneInfo.name}</span>
                    </h3>
                    {(() => {
                      const level = getZoneLevel(selectedZone!);
                      const badge = getActiveZoneStatusBadge(selectedZone!, level);
                      return (
                        <span className={`text-[8px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider ${badge.style} font-sans`}>
                          {badge.label}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Fat Storage Timeline details */}
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-850 space-y-1.5 text-xs font-sans">
                    <h4 className="text-[9px] font-black text-[#00ff88] uppercase tracking-wider flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5" /> 📍 FAT FACTS
                    </h4>
                    <div className="space-y-1 text-slate-350 leading-normal text-[11px]">
                      <p><strong className="text-slate-400 font-semibold">• Gain Stage:</strong> {activeZoneInfo.fatGainStage}</p>
                      <p><strong className="text-slate-400 font-semibold">• Loss Stage:</strong> {activeZoneInfo.fatLossStage}</p>
                      <p className="text-[10px] text-slate-400 border-t border-slate-800 pt-1.5 mt-1.5 italic">
                        {activeZoneInfo.whyStubborn}
                      </p>
                    </div>
                  </div>

                  {/* Recommended Exercises list */}
                  <div className="space-y-1.5 font-sans">
                    <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
                      <Activity className="h-3.5 w-3.5 text-[#00ff88]" /> 🏋️ EXERCISE IMPACT
                    </h4>
                    <div className="grid grid-cols-1 gap-1.5">
                      {activeZoneInfo.exercises.map((ex, i) => (
                        <div key={i} className="flex justify-between items-center bg-slate-950/45 p-2 rounded-lg border border-slate-900/60 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px]">🏅</span>
                            <span className="font-bold text-slate-300 text-[11px]">{ex.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-[8px] font-black px-1.5 py-0.5 rounded ${
                              ex.type === 'Primary' 
                                ? 'bg-emerald-950/60 text-emerald-400' 
                                : ex.type === 'Secondary' 
                                  ? 'bg-blue-950/60 text-blue-400' 
                                  : 'bg-slate-850 text-slate-400'
                            }`}>{ex.type}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="text-[10px] text-slate-450 text-right italic font-medium pt-0.5">
                      Timeline: {activeZoneInfo.exercises[0].weeks} to see change
                    </div>
                  </div>

                  {/* Myth Buster */}
                  <div className="bg-[#122015]/40 border border-emerald-900/20 p-3 rounded-xl space-y-1 text-xs font-sans">
                    <h5 className="text-[9px] font-black text-emerald-450 uppercase tracking-wider flex items-center gap-1">
                      <Zap className="h-3 w-3 text-emerald-400" /> ⚡ MYTH BUSTER
                    </h5>
                    <p className="text-slate-450 italic text-[11px]">Myth: {activeZoneInfo.myth}</p>
                    <p className="text-slate-300 font-medium text-[11px]">
                      <strong className="text-emerald-400">Truth:</strong> {activeZoneInfo.truth}
                    </p>
                  </div>

                </div>

                {/* Navigation: Next Zone Button */}
                <div className="pt-3 border-t border-slate-850 flex gap-2">
                  <button
                    onClick={() => {
                      const next = journeyMode === 'fat-loss' ? activeZoneInfo.nextZone.loss : activeZoneInfo.nextZone.gain;
                      setSelectedZone(next);
                    }}
                    className="flex-grow flex items-center justify-center gap-2 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition cursor-pointer text-center"
                  >
                    <span>Next Affected Zone</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setSelectedZone(null)}
                    className="px-3 py-2 bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-slate-200 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

              </motion.div>
            ) : currentOrganInfo ? (
              <motion.div
                key={selectedOrgan!}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="space-y-4 flex-grow flex flex-col justify-between"
              >
                <div className="space-y-3.5">
                  {/* Badge & Title */}
                  <div className="flex items-center justify-between pr-6 lg:pr-0">
                    <span className="text-[8px] font-black bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-md uppercase tracking-wider border border-indigo-500/20 font-sans">
                      {currentOrganInfo.system}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 italic">
                      {currentOrganInfo.latinName}
                    </span>
                  </div>

                  <h2 className="text-lg font-black text-white font-sans">
                    {currentOrganInfo.name}
                  </h2>

                  <p className="text-xs text-slate-350 leading-relaxed font-sans">
                    {currentOrganInfo.description}
                  </p>

                  {/* Functions List */}
                  <div className="space-y-1.5 font-sans">
                    <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
                      <Activity className="h-3.5 w-3.5 text-indigo-400" /> Primary Functions
                    </h4>
                    <ul className="text-xs text-slate-300 space-y-1 pl-4 list-disc text-[11px]">
                      {currentOrganInfo.functions.map((func, i) => (
                        <li key={i}>{func}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Fascinating Facts */}
                  <div className={`p-3 rounded-xl border text-xs leading-relaxed space-y-1 ${currentOrganInfo.color} font-sans`}>
                    <h5 className="font-bold flex items-center gap-1 text-[9px] uppercase tracking-wider">
                      <Sparkles className="h-3 w-3" /> Anatomy Fact
                    </h5>
                    <p className="italic text-[11px] opacity-90">
                      {currentOrganInfo.facts[0]}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedOrgan(null)}
                  className="w-full mt-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition cursor-pointer text-center"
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
                className="flex-grow flex flex-col items-center justify-center text-center p-4 space-y-4"
              >
                <div className="p-4 bg-slate-900/60 rounded-full border border-slate-800 text-[#00ff88] animate-pulse">
                  <Layers className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-200">Zone Diagnostics</h3>
                  <p className="text-[11px] text-slate-400 mt-1.5 max-w-xs leading-relaxed font-sans">
                    Toggle journey parameters, slide stages, or hover over the body grid. Click any colored zone to display target fitness facts, myth busters, and timelines.
                  </p>
                </div>

                {/* Organ fast links */}
                <div className="grid grid-cols-3 gap-1.5 w-full pt-4 border-t border-slate-900">
                  {[
                    { id: 'face', label: 'Face', icon: '😮' },
                    { id: 'chest', label: 'Chest', icon: '🫁' },
                    { id: 'belly', label: 'Belly', icon: '🫃' },
                    { id: 'arms', label: 'Arms', icon: '💪' },
                    { id: 'hips', label: 'Hips', icon: '🍑' },
                    { id: 'thighs', label: 'Thighs', icon: '🦵' },
                  ].map(org => {
                    const isSelected = selectedZone === org.id;
                    return (
                      <button
                        key={org.id}
                        onClick={() => {
                          setSelectedZone(org.id);
                          setSelectedOrgan(null);
                        }}
                        className={`flex flex-col items-center justify-center p-1.5 rounded-xl text-[10px] border font-bold cursor-pointer transition-all duration-200 ${
                          isSelected
                            ? 'bg-slate-805 border-slate-600 text-white shadow-md'
                            : 'bg-slate-950/60 hover:bg-slate-900/60 border-slate-850 text-slate-400'
                        }`}
                      >
                        <span className="text-sm mb-0.5">{org.icon}</span>
                        <span className="truncate w-full text-center">{org.label}</span>
                      </button>
                    );
                  })}
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* BOTTOM PANEL: Slider + Exercise Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-[#111118] p-5 rounded-2xl border border-slate-800 shadow-lg items-center">
        
        {/* Stage Slider */}
        <div className="col-span-1 lg:col-span-5 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest font-sans">Journey Progress Timeline</span>
            <span className="text-xs font-black text-[#00ff88] bg-[#00ff88]/10 px-2.5 py-0.5 rounded-lg border border-[#00ff88]/20 font-sans">
              Stage {stage}/6: {getStageLabels(journeyMode)[stage - 1]}
            </span>
          </div>
          <input aria-label="Stage"
            type="range"
            min={1}
            max={6}
            step={1}
            value={stage}
            onChange={(e) => setStage(Number(e.target.value))}
            className="w-full accent-[#00ff88] cursor-pointer"
          />
          <div className="flex justify-between text-[9px] font-black text-slate-500 uppercase tracking-wider font-mono">
            <span>{getStageLabels(journeyMode)[0]}</span>
            <span>{getStageLabels(journeyMode)[5]}</span>
          </div>
        </div>

        {/* Exercise Simulator */}
        <div className="col-span-1 lg:col-span-7 space-y-2.5 lg:border-l lg:border-slate-800 lg:pl-6">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest font-sans">Exercise Simulator</span>
            {activeExercise && (
              <span className="text-[9px] font-bold text-slate-350 bg-[#00ff88]/15 border border-[#00ff88]/30 px-2.5 py-0.5 rounded-full animate-pulse font-sans">
                🔥 {EXERCISE_DATA[activeExercise].name} active (+{EXERCISE_DATA[activeExercise].calories})
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {Object.entries(EXERCISE_DATA).map(([key, ex]) => {
              const isActive = activeExercise === key;
              return (
                <button
                  key={key}
                  onClick={() => handleExerciseClick(key)}
                  className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded-xl border text-[10px] font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-slate-850 text-[#00ff88] border-[#00ff88] shadow-md scale-105'
                      : 'bg-transparent border-slate-800 text-slate-400 hover:text-slate-350 hover:bg-slate-900/40'
                  }`}
                  title={`${ex.name} - burns ${ex.calories}/30min`}
                >
                  <span className="text-base">{ex.icon}</span>
                  <span className="truncate font-sans text-[9px]">{key}</span>
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* Static SEO container */}
      <div className="sr-only">
        <h2>Interactive Human Body Composition Visualizer</h2>
        <section>
          <h3>Apple Shape vs Pear Shape Fat Gain</h3>
          <p>Male users typically exhibit apple shape obesity, storing visceral and subcutaneous fat first around the belly. Female templates display pear shape obesity patterns, storing fat around hips, thighs, and glutes first.</p>
        </section>
        <section>
          <h3>Dynamic Muscle building</h3>
          <p>Visualizing muscle growth progression from untrained beginner to elite athletic shapes, showing changes in arms, chest, back, and calves.</p>
        </section>
      </div>

      {/* Disclaimer Footer */}
      <div className="text-center pt-2 pb-1 border-t border-slate-850">
        <p className="text-[11px] text-[#556677] leading-relaxed font-sans">
          ⚕️ Educational only. Fat patterns vary by genetics, hormones & health. Not medical advice. Consult a certified trainer or doctor.
        </p>
      </div>

    </div>
  );
}
