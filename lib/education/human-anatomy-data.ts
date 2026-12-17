export type AnatomySystemKey =
  | 'skeleton'
  | 'muscular'
  | 'circulatory'
  | 'nervous'
  | 'digestive'
  | 'respiratory';

export type AnatomyRenderMode = 'realistic' | 'hologram' | 'xray';
export type AnatomyJourneyGoal = 'none' | 'fat_gain' | 'fat_loss' | 'muscle_build' | 'recomp';

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface AnatomicalStructure {
  id: string;
  name: string;
  system: AnatomySystemKey;
  center: Vector3D;
  explodeOffset: Vector3D;
  cameraFocus: Vector3D;
  cameraDistance: number;
  color: number;
  emissive: number;
  description: string;
  function: string;
  location: string;
  facts: string[];
}

export interface ReelScene {
  id: string;
  title: string;
  subtitle: string;
  systemKey: AnatomySystemKey;
  targetStructureId?: string;
  cameraLook: Vector3D;
  cameraDistance: number;
  yaw: number;
  pitch: number;
  duration: number;
  audioCue?: 'heartbeat' | 'whoosh' | 'nerve' | 'breathe';
}

export const ANATOMY_SYSTEMS: Array<{
  key: AnatomySystemKey;
  label: string;
  color: string;
  hex: number;
  icon: string;
}> = [
  { key: 'skeleton', label: 'Skeletal', color: '#ebd9b2', hex: 0xebd9b2, icon: '🦴' },
  { key: 'muscular', label: 'Muscular', color: '#f97316', hex: 0xf97316, icon: '💪' },
  { key: 'circulatory', label: 'Circulatory', color: '#ef4444', hex: 0xef4444, icon: '❤️' },
  { key: 'nervous', label: 'Nervous', color: '#f59e0b', hex: 0xf59e0b, icon: '🧠' },
  { key: 'respiratory', label: 'Respiratory', color: '#38bdf8', hex: 0x38bdf8, icon: '🫁' },
  { key: 'digestive', label: 'Digestive', color: '#10b981', hex: 0x10b981, icon: '🫀' },
];

export const ANATOMY_JOURNEY_GOALS: Array<{
  key: Exclude<AnatomyJourneyGoal, 'none'>;
  label: string;
  icon: string;
  color: string;
  desc: string;
}> = [
  {
    key: 'fat_gain',
    label: 'Fat Gain',
    icon: '🔴',
    color: '#ef4444',
    desc: 'Caloric surplus simulation: adipose tissue expansion & systemic lipid storage.',
  },
  {
    key: 'fat_loss',
    label: 'Fat Loss',
    icon: '🟢',
    color: '#10b981',
    desc: 'Caloric deficit simulation: mitochondrial beta-oxidation & visceral fat mobilization.',
  },
  {
    key: 'muscle_build',
    label: 'Muscle Build',
    icon: '💪',
    color: '#f97316',
    desc: 'Hypertrophy simulation: myofibrillar protein synthesis & skeletal muscle density.',
  },
  {
    key: 'recomp',
    label: 'Recomposition',
    icon: '🔄',
    color: '#38bdf8',
    desc: 'Body recomposition: simultaneous lean muscle growth & adipose reduction.',
  },
];

export const ANATOMY_STRUCTURES: AnatomicalStructure[] = [
  {
    id: 'skull',
    name: 'Cranium & Facial Skeleton',
    system: 'skeleton',
    center: { x: 0, y: 7.2, z: 0 },
    explodeOffset: { x: 0, y: 1.8, z: 0.4 },
    cameraFocus: { x: 0, y: 7.2, z: 0 },
    cameraDistance: 6,
    color: 0xebd9b2,
    emissive: 0x221a0f,
    description: 'The cranial vault and facial skeleton shielding the brain and sensory organs.',
    function: 'Encloses and protects the cerebrum, eyes, inner ear canals, and jaw articulation.',
    location: 'Superior apex of the axial skeleton',
    facts: [
      'Composed of 22 distinct fused cranial & facial bones',
      'Cranium sutures knit into immovable fibrous joints in adulthood',
      'Mandible is the strongest and only freely movable skull bone',
    ],
  },
  {
    id: 'spine',
    name: 'Vertebral Column (24 Vertebrae)',
    system: 'skeleton',
    center: { x: 0, y: 2.0, z: -0.5 },
    explodeOffset: { x: 0, y: 0, z: -2.0 },
    cameraFocus: { x: 0, y: 2.0, z: -0.3 },
    cameraDistance: 9.5,
    color: 0xdfceaa,
    emissive: 0x1f180d,
    description: 'Flexible S-curved vertebral pillar forming the structural axis of the human body.',
    function: 'Supports axial weight, absorbs compression via discs, and encases the spinal cord.',
    location: 'Posterior midline extending from skull base to pelvis',
    facts: [
      '24 articulated vertebrae (7 cervical, 12 thoracic, 5 lumbar) plus sacrum/coccyx',
      'Cartilaginous intervertebral discs act as hydraulic shock absorbers',
      'Supports full flexion, extension, and axial rotation',
    ],
  },
  {
    id: 'ribcage',
    name: 'Thoracic Cage & Sternum',
    system: 'skeleton',
    center: { x: 0, y: 3.3, z: 0.1 },
    explodeOffset: { x: 0, y: 0.4, z: 1.6 },
    cameraFocus: { x: 0, y: 3.3, z: 0 },
    cameraDistance: 7.5,
    color: 0xd7c49e,
    emissive: 0x1d160b,
    description: 'Osteocartilaginous thoracic arch formed by 12 rib pairs and the central sternum.',
    function: 'Shields heart, great vessels, and lungs while expanding chest volume during breath.',
    location: 'Thorax between neck and abdominal diaphragm',
    facts: [
      '7 true ribs, 3 false ribs, and 2 floating rib pairs',
      'Costal cartilage provides elastic compliance during inspiration',
      'Manubrium and sternal body protect anterior mediastinum',
    ],
  },
  {
    id: 'pelvis',
    name: 'Pelvic Girdle',
    system: 'skeleton',
    center: { x: 0, y: -1.6, z: 0 },
    explodeOffset: { x: 0, y: -1.6, z: 0.4 },
    cameraFocus: { x: 0, y: -1.6, z: 0 },
    cameraDistance: 7.2,
    color: 0xcbb790,
    emissive: 0x1a1409,
    description: 'Sturdy bony ring connecting the lumbar spine cleanly to both lower limbs.',
    function: 'Transfers torso loads symmetrically to hips and houses pelvic viscera.',
    location: 'Inferior trunk base below lumbar L5 vertebra',
    facts: [
      'Fused from ilium, ischium, pubis, sacrum, and coccyx',
      'Sacroiliac ligaments transmit intense walking & running forces',
      'Primary attachment hub for core and gluteal musculature',
    ],
  },
  {
    id: 'heart',
    name: 'Heart & Coronary Vessels',
    system: 'circulatory',
    center: { x: -0.35, y: 3.4, z: 0.45 },
    explodeOffset: { x: -1.8, y: 0.5, z: 1.8 },
    cameraFocus: { x: -0.35, y: 3.4, z: 0.45 },
    cameraDistance: 4.5,
    color: 0xef4444,
    emissive: 0x7f1d1d,
    description: 'Four-chambered striated pump circulating oxygenated and deoxygenated blood.',
    function: 'Pumps ~7,500 liters of blood daily through systemic and pulmonary vascular trees.',
    location: 'Middle mediastinum angled slightly leftward behind sternum',
    facts: [
      'Beats ~100,000 times per day (~35 million times annually)',
      'Sinoatrial (SA) node generates intrinsic cardiac electrical rhythm',
      'Left ventricular wall is 3x thicker to pressurize systemic arteries',
    ],
  },
  {
    id: 'aorta',
    name: 'Aorta & Major Arterial Trunk',
    system: 'circulatory',
    center: { x: 0.05, y: 2.3, z: 0.0 },
    explodeOffset: { x: -1.4, y: -0.2, z: -0.8 },
    cameraFocus: { x: 0, y: 2.5, z: 0 },
    cameraDistance: 8.0,
    color: 0xdc2626,
    emissive: 0x991b1b,
    description: 'Largest elastic artery arching superiorly from heart and descending along spine.',
    function: 'Delivers high-pressure oxygenated blood to cerebral, visceral, and limb arteries.',
    location: 'Ascending arch at heart base descending into thoracic/abdominal retroperitoneum',
    facts: [
      'Internal diameter averages ~2.5 cm in adults',
      'Elastic tunica media smooths systolic-diastolic pulse pressure',
      'Bifurcates near L4 vertebra into common iliac arteries',
    ],
  },
  {
    id: 'lungs',
    name: 'Bilateral Lungs & Bronchi',
    system: 'respiratory',
    center: { x: 0, y: 3.5, z: 0.1 },
    explodeOffset: { x: 2.0, y: 0.5, z: 1.0 },
    cameraFocus: { x: 0, y: 3.5, z: 0.1 },
    cameraDistance: 6.5,
    color: 0x38bdf8,
    emissive: 0x0369a1,
    description: 'Paired elastic pleural organs lined with bronchial trees and capillary alveoli.',
    function: 'Performs continuous O2 uptake and CO2 elimination across alveolar-capillary membranes.',
    location: 'Left & right thoracic cavities flanking the heart',
    facts: [
      'Right lung has 3 lobes; left lung has 2 lobes forming the cardiac notch',
      'Internal alveolar diffusion area spans 70–100 square meters',
      'Contains 300–500 million microscopic alveoli',
    ],
  },
  {
    id: 'brain',
    name: 'Brain & Cerebral Cortex',
    system: 'nervous',
    center: { x: 0, y: 7.45, z: 0.1 },
    explodeOffset: { x: 0, y: 3.0, z: 0.1 },
    cameraFocus: { x: 0, y: 7.45, z: 0.1 },
    cameraDistance: 4.5,
    color: 0xf59e0b,
    emissive: 0x78350f,
    description: 'Bi-hemispheric central command processor governing cognition, memory, and homeostasis.',
    function: 'Integrates sensory perception, orchestrates voluntary movement, and runs autonomic vitals.',
    location: 'Suspended in cerebrospinal fluid inside the cranial vault',
    facts: [
      'Houses ~86 billion neurons & >100 trillion synaptic junctions',
      'Consumes ~20% of resting oxygen & glucose despite ~2% body mass',
      'Comprises cerebrum, cerebellum, thalamus, and brainstem',
    ],
  },
  {
    id: 'spinal_cord',
    name: 'Spinal Cord & Nerve Roots',
    system: 'nervous',
    center: { x: 0, y: 2.4, z: -0.35 },
    explodeOffset: { x: 0, y: 0.8, z: -1.4 },
    cameraFocus: { x: 0, y: 2.4, z: -0.2 },
    cameraDistance: 8.5,
    color: 0xd97706,
    emissive: 0x78350f,
    description: 'High-speed cylindrical tract transmitting neural action potentials along the spine.',
    function: 'Conducts descending motor commands, ascending sensory signals, and spinal reflexes.',
    location: 'Vertebral foramen from brainstem medulla down to L1–L2',
    facts: [
      'Gives rise to 31 paired spinal nerves (cervical to coccygeal)',
      'Protective meninges and CSF buffer against mechanical shock',
      'Fast reflex arcs bypass brain latency for instant withdrawal responses',
    ],
  },
  {
    id: 'stomach',
    name: 'Stomach',
    system: 'digestive',
    center: { x: 0.65, y: 0.9, z: 0.35 },
    explodeOffset: { x: 2.0, y: -0.5, z: 1.3 },
    cameraFocus: { x: 0.65, y: 0.9, z: 0.35 },
    cameraDistance: 5.0,
    color: 0x10b981,
    emissive: 0x065f46,
    description: 'J-shaped smooth-muscle chamber mediating acid breakdown and churning.',
    function: 'Secretes HCl (pH ~1.5–2.0), pepsinogen, and intrinsic factor to form chyme.',
    location: 'Left upper abdominal quadrant beneath diaphragm',
    facts: [
      'Smooth rugae folds expand capacity from ~75 mL to over 1.5 L',
      'Gastric epithelial barrier renews completely every 3–5 days',
      'Three muscular layers mix food into uniform semi-liquid chyme',
    ],
  },
  {
    id: 'liver',
    name: 'Liver (Dual Lobe)',
    system: 'digestive',
    center: { x: -0.75, y: 1.25, z: 0.35 },
    explodeOffset: { x: -2.0, y: -0.3, z: 1.2 },
    cameraFocus: { x: -0.75, y: 1.25, z: 0.35 },
    cameraDistance: 5.2,
    color: 0x059669,
    emissive: 0x064e3b,
    description: 'Bi-lobed metabolic gland synthesizing bile, clotting factors, and plasma proteins.',
    function: 'Detoxifies blood via hepatic portal vein, regulates glycogen, and aids fat digestion.',
    location: 'Right upper abdominal quadrant just beneath diaphragm',
    facts: [
      'Executes over 500 essential biochemical pathways',
      'Unique human solid organ capable of full parenchymal regeneration',
      'Dual blood supply: ~75% hepatic portal vein + ~25% hepatic artery',
    ],
  },
  {
    id: 'pectoralis',
    name: 'Pectoralis Major & Shoulder Flexors',
    system: 'muscular',
    center: { x: 0, y: 3.6, z: 0.8 },
    explodeOffset: { x: 0, y: 0.6, z: 2.6 },
    cameraFocus: { x: 0, y: 3.6, z: 0.8 },
    cameraDistance: 6.2,
    color: 0xf97316,
    emissive: 0x7c2d12,
    description: 'Symmetric fan-shaped chest musculature driving arm adduction and horizontal press.',
    function: 'Generates shoulder flexion, internal rotation, and horizontal pressing force.',
    location: 'Anterior chest wall anchored to clavicle, sternum, and humerus',
    facts: [
      'Distinct clavicular (upper) and sternocostal (lower) muscle heads',
      'Hypertrophies rapidly under progressive mechanical tension',
      'Works synergistically with anterior deltoid and triceps brachii',
    ],
  },
];

export const REEL_STORYLINES: ReelScene[] = [
  {
    id: 'full_intro',
    title: 'THE HUMAN MASTERPIECE',
    subtitle: 'Twelve anatomical landmarks integrated across six physiological systems.',
    systemKey: 'skeleton',
    cameraLook: { x: 0, y: 2.2, z: 0 },
    cameraDistance: 17,
    yaw: 0.25,
    pitch: 0.08,
    duration: 5,
    audioCue: 'whoosh',
  },
  {
    id: 'brain_scene',
    title: 'NEURAL COMMAND CENTER',
    subtitle: '86 billion neurons firing synaptic signals along the brain & spinal cord.',
    systemKey: 'nervous',
    targetStructureId: 'brain',
    cameraLook: { x: 0, y: 7.45, z: 0.1 },
    cameraDistance: 5.0,
    yaw: -0.35,
    pitch: 0.12,
    duration: 6,
    audioCue: 'nerve',
  },
  {
    id: 'cardiac_scene',
    title: 'THE CARDIAC ENGINE',
    subtitle: 'Pumping 7,500 liters daily through the aorta and systemic arterial trunk.',
    systemKey: 'circulatory',
    targetStructureId: 'heart',
    cameraLook: { x: -0.35, y: 3.4, z: 0.45 },
    cameraDistance: 4.8,
    yaw: 0.45,
    pitch: 0.05,
    duration: 6,
    audioCue: 'heartbeat',
  },
  {
    id: 'pulmonary_scene',
    title: 'PULMONARY GAS EXCHANGE',
    subtitle: 'Bilateral lungs inflate rhythmically, diffusing oxygen across 300M+ alveoli.',
    systemKey: 'respiratory',
    targetStructureId: 'lungs',
    cameraLook: { x: 0, y: 3.5, z: 0.1 },
    cameraDistance: 6.5,
    yaw: -0.2,
    pitch: 0.08,
    duration: 6,
    audioCue: 'breathe',
  },
  {
    id: 'gastro_scene',
    title: 'METABOLIC PROCESSING',
    subtitle: 'Stomach acid churning & hepatic filtration transform nutrients into fuel.',
    systemKey: 'digestive',
    targetStructureId: 'liver',
    cameraLook: { x: 0, y: 1.1, z: 0.35 },
    cameraDistance: 5.8,
    yaw: 0.35,
    pitch: 0.08,
    duration: 6,
    audioCue: 'whoosh',
  },
  {
    id: 'muscular_scene',
    title: 'BIOMECHANICAL FORCE',
    subtitle: 'Skeletal musculature transforms neural signals and nutrients into movement.',
    systemKey: 'muscular',
    targetStructureId: 'pectoralis',
    cameraLook: { x: 0, y: 3.6, z: 0.8 },
    cameraDistance: 6.2,
    yaw: -0.3,
    pitch: 0.05,
    duration: 5,
    audioCue: 'whoosh',
  },
];

export function filterAnatomyStructures(query: string): AnatomicalStructure[] {
  const q = query.trim().toLowerCase();
  if (!q) return ANATOMY_STRUCTURES;
  return ANATOMY_STRUCTURES.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      s.system.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.location.toLowerCase().includes(q)
  );
}
