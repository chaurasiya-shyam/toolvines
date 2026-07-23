'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import type { ToolRendererProps } from '@/components/tools/registry-types';

// ─── Types ────────────────────────────────────────────────────────────────────
type SystemKey = 'skeleton' | 'muscular' | 'circulatory' | 'nervous' | 'digestive' | 'respiratory';
type RenderMode = 'realistic' | 'hologram' | 'xray';
type JourneyGoal = 'none' | 'fat_gain' | 'fat_loss' | 'muscle_build' | 'recomp';

interface Vector3D {
  x: number;
  y: number;
  z: number;
}

interface AnatomicalStructure {
  id: string;
  name: string;
  system: SystemKey;
  center: Vector3D;
  cameraFocus: Vector3D;
  cameraDistance: number;
  color: number;
  emissive: number;
  description: string;
  function: string;
  location: string;
  facts: string[];
}

interface ReelScene {
  id: string;
  title: string;
  subtitle: string;
  systemKey: SystemKey;
  targetStructureId?: string;
  cameraLook: Vector3D;
  cameraDistance: number;
  yaw: number;
  pitch: number;
  duration: number;
  audioCue?: 'heartbeat' | 'whoosh' | 'nerve' | 'breathe';
}

// ─── High-Definition Anatomical Dataset ───────────────────────────────────────
const ANATOMY_DATA: AnatomicalStructure[] = [
  // SKELETON
  {
    id: 'skull', name: 'Cranium & Facial Skeleton', system: 'skeleton',
    center: { x: 0, y: 7.2, z: 0 }, cameraFocus: { x: 0, y: 7.2, z: 0 }, cameraDistance: 6,
    color: 0xebd9b2, emissive: 0x221a0f,
    description: 'The cranial vault and facial skeleton shielding the central nervous system and facial architecture.',
    function: 'Encloses and protects the brain, eyes, inner ear mechanisms, and supports jaw articulation.',
    location: 'Superior apex of the axial skeleton',
    facts: ['Composed of 22 distinct fused bones', 'Sutures fuse completely in adulthood', 'Sphenoid bone acts as the central anchor for cranial bones']
  },
  {
    id: 'spine', name: 'Vertebral Column (24 Vertebrae)', system: 'skeleton',
    center: { x: 0, y: 2.0, z: -0.4 }, cameraFocus: { x: 0, y: 2.0, z: 0 }, cameraDistance: 9,
    color: 0xdfceaa, emissive: 0x1f180d,
    description: 'Flexible 33-segment vertebral column forming the structural pillar of the human body.',
    function: 'Bears head and torso axial load, enables multidirectional bending, protects spinal cord.',
    location: 'Posterior midline extending from skull base to pelvis',
    facts: ['24 movable vertebrae (7 cervical, 12 thoracic, 5 lumbar) plus sacrum and coccyx', 'Intervertebral discs act as hydraulic shock absorbers', 'Has 4 natural lordotic and kyphotic curves']
  },
  {
    id: 'ribcage', name: 'Thoracic Cage & Ribs', system: 'skeleton',
    center: { x: 0, y: 3.2, z: 0 }, cameraFocus: { x: 0, y: 3.2, z: 0 }, cameraDistance: 7,
    color: 0xd7c49e, emissive: 0x1d160b,
    description: 'Bony osteocartilaginous cage formed by 12 rib pairs, sternum, and thoracic spine.',
    function: 'Shields cardiac and pulmonary organs from impact while expanding during inhalation.',
    location: 'Thorax between neck and abdominal diaphragm',
    facts: ['12 pairs of ribs (7 true, 3 false, 2 floating)', 'Costal cartilage provides respiratory compliance', 'Sternum consists of manubrium, body, and xiphoid process']
  },
  {
    id: 'pelvis', name: 'Pelvic Girdle', system: 'skeleton',
    center: { x: 0, y: -1.6, z: 0 }, cameraFocus: { x: 0, y: -1.6, z: 0 }, cameraDistance: 7,
    color: 0xcbb790, emissive: 0x1a1409,
    description: 'Heavy pelvic basin uniting the axial spinal column to lower appendicular limbs.',
    function: 'Transfers body weight to lower limbs, protects pelvic and reproductive organs.',
    location: 'Lower trunk connecting spine to femurs',
    facts: ['Formed by ilium, ischium, pubis, sacrum, and coccyx', 'Wider and shorter in females for childbearing', 'Sacroiliac joints transfer massive load']
  },

  // CIRCULATORY
  {
    id: 'heart', name: 'Heart & Coronary Vessels', system: 'circulatory',
    center: { x: -0.4, y: 3.4, z: 0.5 }, cameraFocus: { x: -0.4, y: 3.4, z: 0.5 }, cameraDistance: 4.5,
    color: 0xef4444, emissive: 0x7f1d1d,
    description: 'The 4-chambered muscular pump driving systemic and pulmonary blood flow.',
    function: 'Pumps ~7,500 liters of blood daily through 100,000 km of vascular pathways.',
    location: 'Middle mediastinum of chest, angled slightly left of sternum',
    facts: ['Beats ~100,000 times per day', 'Generates its own electrical impulses via SA node', 'Left ventricle myocardium is 3x thicker than right']
  },
  {
    id: 'aorta', name: 'Aorta & Vascular Tree', system: 'circulatory',
    center: { x: -0.1, y: 2.8, z: 0.1 }, cameraFocus: { x: 0, y: 2.5, z: 0 }, cameraDistance: 7,
    color: 0xdc2626, emissive: 0x991b1b,
    description: 'Main arterial trunk delivering high-pressure oxygenated blood from left ventricle.',
    function: 'Distributes oxygenated blood through major systemic arterial branches.',
    location: 'Originates at left ventricle, arches superiorly, descends along spine',
    facts: ['Internal diameter of ~2.5 cm', 'Elastic arterial walls absorb systolic pressure pulses', 'Branches into carotid, subclavian, and iliac arteries']
  },

  // RESPIRATORY
  {
    id: 'lungs', name: 'Bilateral Lungs', system: 'respiratory',
    center: { x: 0, y: 3.5, z: 0.2 }, cameraFocus: { x: 0, y: 3.5, z: 0 }, cameraDistance: 6,
    color: 0x38bdf8, emissive: 0x0369a1,
    description: 'Paired spongy gas-exchange organs containing millions of micro-alveoli.',
    function: 'Oxygenates pulmonary blood while clearing metabolic carbon dioxide.',
    location: 'Left and right pleural cavities of the chest',
    facts: ['Right lung has 3 lobes; left lung has 2 to accommodate heart', 'Total internal surface area is ~70-100 m²', 'Contains ~300-500 million micro-alveoli']
  },

  // NERVOUS
  {
    id: 'brain', name: 'Brain & Cerebral Cortex', system: 'nervous',
    center: { x: 0, y: 7.5, z: 0.2 }, cameraFocus: { x: 0, y: 7.5, z: 0.2 }, cameraDistance: 4.5,
    color: 0xf59e0b, emissive: 0x78350f,
    description: 'Central control center of cognition, sensory perception, and motor coordination.',
    function: 'Processes input, stores memory, generates thought, and regulates involuntary vitals.',
    location: 'Enclosed within cranial cavity of the skull',
    facts: ['Contains ~86 billion neurons and 100 trillion synaptic connections', 'Consumes 20% of body metabolic energy', 'Divided into cerebrum, cerebellum, and brainstem']
  },
  {
    id: 'spinal_cord', name: 'Spinal Cord', system: 'nervous',
    center: { x: 0, y: 2.2, z: -0.3 }, cameraFocus: { x: 0, y: 2.2, z: 0 }, cameraDistance: 7,
    color: 0xd97706, emissive: 0x78350f,
    description: 'Primary neural highway conducting motor signals down and sensory inputs up.',
    function: 'Relays brain impulses to peripheral nerve networks, coordinates reflexes.',
    location: 'Protected within vertebral canal from brainstem to L1/L2',
    facts: ['31 pairs of spinal nerves originate along spinal segments', 'Terminates in conus medullaris and cauda equina', 'Myelinated white matter surrounds central gray core']
  },

  // DIGESTIVE
  {
    id: 'stomach', name: 'Stomach', system: 'digestive',
    center: { x: -0.8, y: 1.0, z: 0.4 }, cameraFocus: { x: -0.8, y: 1.0, z: 0.4 }, cameraDistance: 5,
    color: 0x10b981, emissive: 0x065f46,
    description: 'J-shaped muscular organ performing mechanical churning and acidic digestion.',
    function: 'Secretes hydrochloric acid (pH 1.5-2.0) and pepsinogen to convert food into chyme.',
    location: 'Upper left quadrant of abdominal cavity below diaphragm',
    facts: ['Can expand from 75ml to 1.5 liters when full', 'Stomach lining replaces itself every 3-5 days', 'Peristaltic waves churn chyme continuously']
  },
  {
    id: 'liver', name: 'Liver', system: 'digestive',
    center: { x: 1.0, y: 1.2, z: 0.3 }, cameraFocus: { x: 1.0, y: 1.2, z: 0.3 }, cameraDistance: 5,
    color: 0x059669, emissive: 0x064e3b,
    description: 'Largest internal solid organ carrying out metabolic filtration and bile production.',
    function: 'Filters blood, synthesizes proteins, stores glycogen, and metabolizes toxins.',
    location: 'Upper right quadrant under diaphragm',
    facts: ['Performs over 500 vital metabolic biochemical functions', 'Only organ capable of complete tissue regeneration', 'Receives dual blood supply from portal vein and hepatic artery']
  },

  // MUSCULAR
  {
    id: 'pectoralis', name: 'Pectoralis Major', system: 'muscular',
    center: { x: 0, y: 3.6, z: 0.9 }, cameraFocus: { x: 0, y: 3.6, z: 0.9 }, cameraDistance: 5.5,
    color: 0xf97316, emissive: 0x7c2d12,
    description: 'Fan-shaped anterior chest muscle connecting ribcage to upper arm.',
    function: 'Flexes, adducts, and internally rotates the humerus at shoulder joint.',
    location: 'Anterior chest wall spanning sternum to armpit',
    facts: ['Composed of clavicular and sternocostal heads', 'Forms the anterior wall of the armpit', 'Primary muscle utilized in pushing movements']
  }
];

// Dedicated Storylines for Options
const REEL_STORYLINES: Record<string, ReelScene[]> = {
  full: [
    {
      id: 'full_intro', title: 'THE HUMAN MASTERPIECE', subtitle: 'Welcome to the 3D Bio-Simulator. An interconnected marvel of 37 trillion living cells.',
      systemKey: 'skeleton', cameraLook: { x: 0, y: 2, z: 0 }, cameraDistance: 17, yaw: 0.3, pitch: 0.1, duration: 6, audioCue: 'whoosh'
    },
    {
      id: 'brain_scene', title: 'THE NEURAL COMMAND CENTER', subtitle: 'The Brain houses 86 billion neurons firing 100 trillion synaptic electric impulses.',
      systemKey: 'nervous', targetStructureId: 'brain', cameraLook: { x: 0, y: 7.5, z: 0.2 }, cameraDistance: 4.8, yaw: -0.4, pitch: 0.1, duration: 7, audioCue: 'nerve'
    },
    {
      id: 'cardiac_scene', title: 'THE CARDIAC MUSCULAR ENGINE', subtitle: 'Beating ~100,000 times daily, the Heart pumps 7,500 liters of blood through arterial pathways.',
      systemKey: 'circulatory', targetStructureId: 'heart', cameraLook: { x: -0.4, y: 3.4, z: 0.5 }, cameraDistance: 4.5, yaw: 0.5, pitch: 0.05, duration: 7, audioCue: 'heartbeat'
    },
    {
      id: 'pulmonary_scene', title: 'PULMONARY GAS EXCHANGE', subtitle: '300 million micro-alveoli expand in rhythm, absorbing vital atmospheric oxygen into capillaries.',
      systemKey: 'respiratory', targetStructureId: 'lungs', cameraLook: { x: 0, y: 3.5, z: 0 }, cameraDistance: 6, yaw: -0.2, pitch: 0.1, duration: 7, audioCue: 'breathe'
    },
    {
      id: 'gastro_scene', title: 'METABOLIC DIGESTION & FILTRATION', subtitle: 'The Stomach and multi-lobed Liver execute 500+ chemical reactions for cellular energy.',
      systemKey: 'digestive', targetStructureId: 'liver', cameraLook: { x: 0.4, y: 1.2, z: 0.3 }, cameraDistance: 5.2, yaw: 0.4, pitch: 0.1, duration: 7, audioCue: 'whoosh'
    },
    {
      id: 'full_outro', title: 'THE LIVING SYNCHRONY', subtitle: 'Six integrated physiological systems working in perfect biological harmony.',
      systemKey: 'skeleton', cameraLook: { x: 0, y: 2, z: 0 }, cameraDistance: 16, yaw: -0.5, pitch: 0.2, duration: 6, audioCue: 'whoosh'
    }
  ]
};

const SYSTEMS: { key: SystemKey; label: string; color: string; hex: number; icon: string }[] = [
  { key: 'skeleton', label: 'Skeletal', color: '#ebd9b2', hex: 0xebd9b2, icon: '🦴' },
  { key: 'muscular', label: 'Muscular', color: '#f97316', hex: 0xf97316, icon: '💪' },
  { key: 'circulatory', label: 'Circulatory', color: '#ef4444', hex: 0xef4444, icon: '❤️' },
  { key: 'nervous', label: 'Nervous', color: '#f59e0b', hex: 0xf59e0b, icon: '🧠' },
  { key: 'respiratory', label: 'Respiratory', color: '#38bdf8', hex: 0x38bdf8, icon: '🫁' },
  { key: 'digestive', label: 'Digestive', color: '#10b981', hex: 0x10b981, icon: '🫀' }
];

const JOURNEY_GOALS: { key: JourneyGoal; label: string; icon: string; color: string; desc: string }[] = [
  { key: 'fat_gain', label: 'Fat Gain', icon: '🔴', color: '#ef4444', desc: 'Caloric surplus simulation: lipid adipose tissue expansion & energy storage.' },
  { key: 'fat_loss', label: 'Fat Loss', icon: '🟢', color: '#10b981', desc: 'Caloric deficit simulation: mitochondrial beta-oxidation & fat breakdown.' },
  { key: 'muscle_build', label: 'Muscle Build', icon: '💪', color: '#f97316', desc: 'Hypertrophy simulation: muscle myofibril protein synthesis & muscle density.' },
  { key: 'recomp', label: 'Recomposition', icon: '🔄', color: '#38bdf8', desc: 'Body recomposition: simultaneous muscle gain and visceral fat reduction.' },
];

function playAudioCue(type: 'heartbeat' | 'click' | 'whoosh' | 'hover' | 'nerve' | 'breathe') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (type === 'heartbeat') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(65, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.16);
    } else if (type === 'whoosh') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.21);
    } else if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.09);
    }
  } catch {
    // ignore
  }
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function HumanBodyExplorer({ tool }: ToolRendererProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Three.js Scene Refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const mainGroupRef = useRef<THREE.Group | null>(null);
  const meshMapRef = useRef<Map<THREE.Mesh, AnatomicalStructure>>(new Map());
  const animFrameIdRef = useRef<number | null>(null);

  // Particle Systems
  const bloodParticlesRef = useRef<THREE.Points | null>(null);
  const sparkParticlesRef = useRef<THREE.Points | null>(null);

  // States
  const [renderMode, setRenderMode] = useState<RenderMode>('realistic');
  const [journeyGoal, setJourneyGoal] = useState<JourneyGoal>('none');
  const [isExploded, setIsExploded] = useState(false);
  const [explosionFactor, setExplosionFactor] = useState(0);
  const [systemOpacity, setSystemOpacity] = useState<Record<SystemKey, number>>({
    skeleton: 1, muscular: 1, circulatory: 1, nervous: 1, respiratory: 1, digestive: 1
  });
  const [activeSystems, setActiveSystems] = useState<Set<SystemKey>>(
    new Set(['skeleton', 'circulatory', 'respiratory', 'nervous', 'digestive', 'muscular'])
  );
  const [selectedStructure, setSelectedStructure] = useState<AnatomicalStructure | null>(null);
  const [hoveredStructure, setHoveredStructure] = useState<AnatomicalStructure | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // 🎬 Reel Engine States
  const [isReelPlaying, setIsReelPlaying] = useState(false);
  const [reelStoryKey, setReelStoryKey] = useState<string>('full');
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [reelProgress, setReelProgress] = useState(0);
  const reelTimerRef = useRef<any>(null);

  // Camera Lerp Targets
  const targetCamPosRef = useRef(new THREE.Vector3(0, 0, 16));
  const targetCamLookRef = useRef(new THREE.Vector3(0, 0, 0));
  const currentCamLookRef = useRef(new THREE.Vector3(0, 0, 0));

  // Orbit Controls State
  const isDraggingRef = useRef(false);
  const prevMousePosRef = useRef({ x: 0, y: 0 });
  const camAngleRef = useRef({ yaw: 0, pitch: 0 });

  const activeReelStory = REEL_STORYLINES[reelStoryKey] || REEL_STORYLINES['full'];
  const activeScene = activeReelStory[currentSceneIndex] || activeReelStory[0];

  // Initialize Three.js Engine
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 700;
    const height = container.clientHeight || 700;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020610);
    scene.fog = new THREE.FogExp2(0x020610, 0.02);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 16);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;

    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const ambientLight = new THREE.AmbientLight(0xe0f2fe, 0.7);
    scene.add(ambientLight);

    const mainKeyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    mainKeyLight.position.set(12, 18, 12);
    scene.add(mainKeyLight);

    const rimBlueLight = new THREE.DirectionalLight(0x38bdf8, 3.0);
    rimBlueLight.position.set(-12, -6, -12);
    scene.add(rimBlueLight);

    const mainGroup = new THREE.Group();
    scene.add(mainGroup);
    mainGroupRef.current = mainGroup;

    buildHDAnatomyMeshes(mainGroup, meshMapRef.current);

    const bloodParticles = buildVascularParticleSystem();
    scene.add(bloodParticles);
    bloodParticlesRef.current = bloodParticles;

    const sparkParticles = buildSynapticSparkSystem();
    scene.add(sparkParticles);
    sparkParticlesRef.current = sparkParticles;

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();

    const animate = () => {
      const elapsedTime = clock.getElapsedTime();

      const yaw = camAngleRef.current.yaw;
      const pitch = camAngleRef.current.pitch;

      currentCamLookRef.current.lerp(targetCamLookRef.current, 0.08);

      const targetX = currentCamLookRef.current.x + targetCamPosRef.current.z * Math.sin(yaw) * Math.cos(pitch);
      const targetY = currentCamLookRef.current.y + targetCamPosRef.current.z * Math.sin(pitch);
      const targetZ = currentCamLookRef.current.z + targetCamPosRef.current.z * Math.cos(yaw) * Math.cos(pitch);

      camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.08);
      camera.lookAt(currentCamLookRef.current);

      mainGroup.children.forEach((obj) => {
        if (obj.userData.id === 'heart') {
          const beat = 1.0 + Math.pow(Math.sin(elapsedTime * 6), 4) * 0.12;
          obj.scale.set(beat, beat, beat);
        } else if (obj.userData.id === 'lungs') {
          const breath = 1.0 + Math.sin(elapsedTime * 1.6) * 0.06;
          obj.scale.set(breath, breath, breath);
        }
      });

      renderer.render(scene, camera);
      animFrameIdRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      if (renderer.domElement?.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Update System Opacities & Render Modes
  useEffect(() => {
    if (!mainGroupRef.current) return;
    mainGroupRef.current.children.forEach((child) => {
      const sys = child.userData.system as SystemKey;
      const isVisible = sys ? activeSystems.has(sys) : true;
      child.visible = isVisible;

      if (!isVisible) return;
      const targetOpacity = sys ? systemOpacity[sys] ?? 1 : 1;

      child.traverse((node) => {
        if (node instanceof THREE.Mesh && node.material) {
          const mat = node.material as THREE.MeshStandardMaterial;

          if (renderMode === 'hologram') {
            mat.wireframe = true;
            mat.emissive.setHex(0x0284c7);
            mat.emissiveIntensity = 0.8;
            mat.opacity = 0.6 * targetOpacity;
            mat.transparent = true;
          } else if (renderMode === 'xray') {
            mat.wireframe = false;
            mat.emissive.setHex(0x38bdf8);
            mat.emissiveIntensity = 0.5;
            mat.opacity = 0.35 * targetOpacity;
            mat.transparent = true;
          } else {
            mat.wireframe = false;
            mat.emissive.setHex(child.userData.emissive ?? 0x111111);
            mat.emissiveIntensity = 0.3;
            mat.opacity = targetOpacity;
            mat.transparent = targetOpacity < 1.0;
          }
        }
      });
    });
  }, [activeSystems, systemOpacity, renderMode]);

  // Raycasting Mouse Picking
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || !cameraRef.current || !mainGroupRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);

    const intersects = raycaster.intersectObjects(mainGroupRef.current.children, true);

    if (intersects.length > 0) {
      let topMesh: THREE.Mesh | null = null;
      for (const hit of intersects) {
        if (hit.object instanceof THREE.Mesh && hit.object.visible) {
          topMesh = hit.object; break;
        }
      }

      if (topMesh) {
        let parentObj: THREE.Object3D | null = topMesh;
        while (parentObj && !parentObj.userData.id && parentObj !== mainGroupRef.current) {
          parentObj = parentObj.parent;
        }
        const targetId = parentObj?.userData.id || topMesh.userData.id;
        const data = ANATOMY_DATA.find(d => d.id === targetId);

        if (data) {
          setSelectedStructure(data);
          playAudioCue('click');
          return;
        }
      }
    }
    setSelectedStructure(null);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDraggingRef.current) {
      const deltaX = e.clientX - prevMousePosRef.current.x;
      const deltaY = e.clientY - prevMousePosRef.current.y;

      camAngleRef.current.yaw -= deltaX * 0.007;
      camAngleRef.current.pitch = Math.max(-0.8, Math.min(0.8, camAngleRef.current.pitch + deltaY * 0.007));

      prevMousePosRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const toggleSystem = (key: SystemKey) => {
    setActiveSystems(prev => {
      const next = new Set(prev);
      if (next.has(key)) { if (next.size > 1) next.delete(key); }
      else next.add(key);
      return next;
    });
  };

  const activeRegion = selectedStructure || hoveredStructure;
  const currentGoalData = JOURNEY_GOALS.find(g => g.key === journeyGoal);

  return (
    <div className="flex flex-col gap-4 w-full bg-[#020610] p-4 rounded-2xl shadow-2xl" style={{ fontFamily: "'Inter', sans-serif" }}>

      {/* Main Upper Section: Left Control Panel, Center 3D Canvas, Right Detail Panel */}
      <div className="flex flex-col lg:flex-row gap-0 rounded-2xl overflow-hidden border border-sky-900/50 bg-[#06101e] min-h-[620px]">

        {/* Left Control Panel: Exercise Simulator & Systems */}
        <div className="w-full lg:w-80 flex-shrink-0 bg-[#06101e]/95 border-r border-sky-900/40 flex flex-col">
          <div className="p-4 border-b border-sky-900/40">
            <h1 className="text-base font-black tracking-tight text-white flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse" />
              EXERCISE SIMULATOR
            </h1>
            <p className="text-[10px] text-sky-400/80 font-mono mt-0.5">Metabolic Transformation Engine</p>
          </div>

          {/* Journey Mode Goal Selector */}
          <div className="p-3 border-b border-sky-900/30">
            <p className="text-[9px] font-mono font-bold uppercase tracking-wider text-sky-400 mb-2">Journey Mode Target</p>
            <div className="grid grid-cols-2 gap-2">
              {JOURNEY_GOALS.map(goal => {
                const isSelected = journeyGoal === goal.key;
                return (
                  <button
                    key={goal.key}
                    onClick={() => {
                      setJourneyGoal(isSelected ? 'none' : goal.key);
                      playAudioCue('click');
                    }}
                    className={`p-2.5 rounded-xl border flex flex-col items-start gap-1 transition-all ${isSelected ? 'bg-sky-900/60 border-sky-400 shadow-md shadow-sky-500/20' : 'bg-[#0b1b30] border-sky-800/40 hover:bg-sky-900/40'}`}
                  >
                    <div className="flex items-center gap-1.5 w-full">
                      <span className="text-sm">{goal.icon}</span>
                      <span className="text-xs font-bold text-white leading-tight">{goal.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            {currentGoalData && (
              <div className="mt-2.5 p-2.5 rounded-xl bg-sky-950/60 border border-sky-800/60 text-[11px] text-sky-200 leading-relaxed">
                <span className="font-bold" style={{ color: currentGoalData.color }}>● {currentGoalData.label}:</span> {currentGoalData.desc}
              </div>
            )}
          </div>

          {/* System Layers (X-Ray Overlay) */}
          <div className="p-3 flex-1 overflow-y-auto">
            <p className="text-[9px] font-mono font-bold uppercase tracking-wider text-sky-400 mb-2">System Layers (X-Ray Overlay)</p>
            <div className="space-y-1.5">
              {SYSTEMS.map(sys => {
                const active = activeSystems.has(sys.key);
                return (
                  <button
                    key={sys.key}
                    onClick={() => toggleSystem(sys.key)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all text-left"
                    style={{
                      background: active ? `rgba(${hexToRgbParts(sys.hex)}, 0.15)` : 'rgba(10,25,45,0.4)',
                      border: active ? `1px solid ${sys.color}` : '1px solid rgba(30,60,90,0.4)'
                    }}
                  >
                    <span className="text-sm">{sys.icon}</span>
                    <span className="text-xs font-semibold" style={{ color: active ? sys.color : '#64748b' }}>{sys.label}</span>
                    <div className="ml-auto w-2 h-2 rounded-full" style={{ backgroundColor: active ? sys.color : '#1e293b' }} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center 3D WebGL Canvas */}
        <div
          ref={containerRef}
          onClick={handleCanvasClick}
          onMouseDown={e => { isDraggingRef.current = true; prevMousePosRef.current = { x: e.clientX, y: e.clientY }; }}
          onMouseMove={handleMouseMove}
          onMouseUp={() => { isDraggingRef.current = false; }}
          onWheel={e => { targetCamPosRef.current.z = Math.max(5, Math.min(25, targetCamPosRef.current.z + e.deltaY * 0.01)); }}
          className="flex-1 relative bg-[#020610] overflow-hidden min-h-[500px] cursor-grab active:cursor-grabbing"
        >
          <div ref={mountRef} className="w-full h-full absolute inset-0" />

          {/* Floating Target Card */}
          {activeRegion && (
            <div className="absolute top-4 right-4 pointer-events-none bg-sky-950/90 border border-sky-400/60 p-3 rounded-2xl backdrop-blur-md max-w-xs shadow-xl">
              <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-sky-400">
                🎯 TARGET LOCKED · {activeRegion.system}
              </span>
              <h3 className="text-sm font-black text-white mt-0.5">{activeRegion.name}</h3>
              <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">{activeRegion.description}</p>
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="w-full lg:w-80 flex-shrink-0 bg-[#06101e]/95 border-l border-sky-900/40 flex flex-col">
          {selectedStructure ? (
            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[9px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-sky-950 border border-sky-800 text-sky-400">
                    {selectedStructure.system}
                  </span>
                  <h2 className="text-lg font-black text-white mt-1.5">{selectedStructure.name}</h2>
                </div>
                <button onClick={() => setSelectedStructure(null)} className="w-6 h-6 rounded-full bg-sky-950 border border-sky-800 text-slate-400 hover:text-white flex items-center justify-center text-xs">✕</button>
              </div>

              <div className="space-y-3 text-xs text-slate-300">
                <div className="p-3 rounded-xl bg-sky-950/50 border border-sky-900/60">
                  <p className="text-[10px] font-mono font-bold text-sky-400 uppercase mb-1">Anatomical Overview</p>
                  <p className="leading-relaxed">{selectedStructure.description}</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-900/40">
                  <p className="text-[10px] font-mono font-bold text-emerald-400 uppercase mb-1">Physiological Function</p>
                  <p className="leading-relaxed">{selectedStructure.function}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 flex-1 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-sky-950/80 border border-sky-800/60 flex items-center justify-center text-2xl mb-3">
                🏋️‍♂️
              </div>
              <h3 className="text-sm font-bold text-white mb-1">Metabolic Simulator</h3>
              <p className="text-xs text-slate-400 leading-relaxed">Select a Journey Goal or click 3D structures on the body diagram.</p>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM SECTION: 🎬 Pioneer 3D Reel Engine Storytelling Suite */}
      <div className="w-full bg-[#06101e] border border-sky-900/40 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white text-lg font-bold shadow-lg shadow-sky-500/20">
            🎬
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Cinematic 3D Story Tour (Reel Engine)</h3>
            <p className="text-xs text-slate-400">Automated 3D camera sweeps, synced narration cues &amp; live subtitles.</p>
          </div>
        </div>

        <button
          onClick={() => {
            setIsReelPlaying(true);
            setSelectedStructure(null);
            playAudioCue('whoosh');
          }}
          className="w-full md:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold text-xs hover:from-sky-400 hover:to-indigo-500 transition-all shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2"
        >
          <span>▶ Play Full 3D Reel Tour (45s)</span>
        </button>
      </div>

    </div>
  );
}

// ─── Three.js Procedural Mesh Generators ──────────────────────────────────────
function buildHDAnatomyMeshes(group: THREE.Group, map: Map<THREE.Mesh, AnatomicalStructure>) {
  const skullGeo = new THREE.SphereGeometry(1.35, 32, 32);
  skullGeo.scale(1, 1.25, 1.1);
  const skullMat = new THREE.MeshStandardMaterial({ color: 0xebd9b2, roughness: 0.35, emissive: 0x221a0f, emissiveIntensity: 0.3 });
  const skullMesh = new THREE.Mesh(skullGeo, skullMat);
  skullMesh.position.set(0, 7.2, 0);
  skullMesh.userData = { id: 'skull', system: 'skeleton' };
  group.add(skullMesh);

  const spineGroup = new THREE.Group();
  spineGroup.userData = { id: 'spine', system: 'skeleton' };
  const vertGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.22, 16);
  const vertMat = new THREE.MeshStandardMaterial({ color: 0xdfceaa, roughness: 0.45 });
  for (let y = -0.5; y <= 5.8; y += 0.3) {
    const vert = new THREE.Mesh(vertGeo, vertMat);
    vert.position.set(0, y, Math.sin(y * 0.5) * 0.25 - 0.4);
    spineGroup.add(vert);
  }
  group.add(spineGroup);

  const heartGeo = new THREE.SphereGeometry(0.85, 32, 32);
  heartGeo.scale(1, 1.2, 0.85);
  const heartMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25, emissive: 0x991b1b, emissiveIntensity: 0.5 });
  const heartMesh = new THREE.Mesh(heartGeo, heartMat);
  heartMesh.position.set(-0.4, 3.4, 0.5);
  heartMesh.userData = { id: 'heart', system: 'circulatory' };
  group.add(heartMesh);
}

function buildVascularParticleSystem(): THREE.Points {
  const count = 150;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 1.5;
    positions[i * 3 + 1] = -8 + Math.random() * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.15, color: 0xef4444, transparent: true, opacity: 0.8 }));
}

function buildSynapticSparkSystem(): THREE.Points {
  const count = 100;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 2.0;
    positions[i * 3 + 1] = 7.0 + (Math.random() - 0.5) * 1.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 2.0;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.12, color: 0xfbbf24, transparent: true, opacity: 0.9 }));
}

function hexToRgbParts(hex: number | string): string {
  const num = typeof hex === 'number' ? hex : parseInt(hex.replace('#', ''), 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r},${g},${b}`;
}
