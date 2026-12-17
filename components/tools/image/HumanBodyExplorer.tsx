'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, Layers, Pause, Play, RotateCcw, Search, SkipBack, SkipForward, Sparkles, X } from 'lucide-react';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import {
  ANATOMY_JOURNEY_GOALS,
  ANATOMY_STRUCTURES,
  ANATOMY_SYSTEMS,
  REEL_STORYLINES,
  filterAnatomyStructures,
  type AnatomicalStructure,
  type AnatomyJourneyGoal,
  type AnatomyRenderMode,
  type AnatomySystemKey,
} from '@/lib/education/human-anatomy-data';

function playAudioCue(type: 'heartbeat' | 'click' | 'whoosh' | 'nerve' | 'breathe') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    if (type === 'heartbeat') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(65, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.14);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.16);
    } else if (type === 'breathe' || type === 'whoosh') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'breathe' ? 220 : 300, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.2);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(type === 'nerve' ? 920 : 740, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(now + 0.09);
    }
  } catch {
    // Ignore blocked WebAudio in non-interactive headless tests
  }
}

export default function HumanBodyExplorer({ tool: _tool }: Partial<ToolRendererProps> = {}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Three.js scene refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const mainGroupRef = useRef<THREE.Group | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const bloodParticlesRef = useRef<THREE.Points | null>(null);
  const sparkParticlesRef = useRef<THREE.Points | null>(null);

  // Interactive UI states
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [renderMode, setRenderMode] = useState<AnatomyRenderMode>('realistic');
  const [journeyGoal, setJourneyGoal] = useState<AnatomyJourneyGoal>('none');
  const [explosionFactor, setExplosionFactor] = useState<number>(0);
  const [activeSystems, setActiveSystems] = useState<Set<AnatomySystemKey>>(
    () => new Set(['skeleton', 'muscular', 'circulatory', 'nervous', 'respiratory', 'digestive'])
  );
  const [selectedStructure, setSelectedStructure] = useState<AnatomicalStructure | null>(
    ANATOMY_STRUCTURES.find((s) => s.id === 'heart') ?? ANATOMY_STRUCTURES[0]
  );
  const [hoveredStructure, setHoveredStructure] = useState<AnatomicalStructure | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Reel Tour playback states
  const [isReelPlaying, setIsReelPlaying] = useState(false);
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [reelProgress, setReelProgress] = useState(0);

  // Camera orbit/zoom targets
  const targetCamDistRef = useRef(16);
  const targetCamLookRef = useRef(new THREE.Vector3(0, 2.2, 0));
  const currentCamLookRef = useRef(new THREE.Vector3(0, 2.2, 0));
  const camAngleRef = useRef({ yaw: 0.2, pitch: 0.06 });
  const isDraggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const prevPosRef = useRef({ x: 0, y: 0 });
  const explosionRef = useRef(0);
  const journeyGoalRef = useRef<AnatomyJourneyGoal>('none');

  useEffect(() => {
    explosionRef.current = explosionFactor;
    journeyGoalRef.current = journeyGoal;
  }, [explosionFactor, journeyGoal]);

  const filteredStructures = useMemo(() => filterAnatomyStructures(searchQuery), [searchQuery]);
  const activeScene = REEL_STORYLINES[currentSceneIndex] || REEL_STORYLINES[0];

  const focusOnStructure = useCallback((structure: AnatomicalStructure) => {
    setSelectedStructure(structure);
    setActiveSystems((prev) => {
      if (prev.has(structure.system)) return prev;
      const next = new Set(prev);
      next.add(structure.system);
      return next;
    });
    targetCamLookRef.current.set(
      structure.cameraFocus.x,
      structure.cameraFocus.y,
      structure.cameraFocus.z
    );
    targetCamDistRef.current = Math.max(4.5, structure.cameraDistance + 1.5);
    playAudioCue('click');
  }, []);

  const resetCameraView = useCallback(() => {
    targetCamLookRef.current.set(0, 2.2, 0);
    targetCamDistRef.current = 16;
    camAngleRef.current = { yaw: 0.2, pitch: 0.06 };
    setExplosionFactor(0);
  }, []);

  // Initialize Three.js WebGL engine safely
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      const rafId = requestAnimationFrame(() => setWebglUnavailable(true));
      return () => cancelAnimationFrame(rafId);
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020610);
    scene.fog = new THREE.FogExp2(0x020610, 0.018);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.2, 16);
    cameraRef.current = camera;

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    scene.add(new THREE.AmbientLight(0xe0f2fe, 0.85));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(12, 18, 12);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.6);
    rimLight.position.set(-12, -4, -12);
    scene.add(rimLight);

    const mainGroup = new THREE.Group();
    scene.add(mainGroup);
    mainGroupRef.current = mainGroup;
    buildAllAnatomyGroups(mainGroup);

    const bloodParticles = buildVascularParticleSystem();
    scene.add(bloodParticles);
    bloodParticlesRef.current = bloodParticles;

    const sparkParticles = buildSynapticSparkSystem();
    scene.add(sparkParticles);
    sparkParticlesRef.current = sparkParticles;

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    const camTargetPos = new THREE.Vector3();

    const animate = () => {
      const elapsed = clock.getElapsedTime();
      const { yaw, pitch } = camAngleRef.current;

      currentCamLookRef.current.lerp(targetCamLookRef.current, 0.09);
      const dist = targetCamDistRef.current;

      camTargetPos.set(
        currentCamLookRef.current.x + dist * Math.sin(yaw) * Math.cos(pitch),
        currentCamLookRef.current.y + dist * Math.sin(pitch),
        currentCamLookRef.current.z + dist * Math.cos(yaw) * Math.cos(pitch)
      );
      camera.position.lerp(camTargetPos, 0.09);
      camera.lookAt(currentCamLookRef.current);

      const exp = explosionRef.current;
      const goal = journeyGoalRef.current;

      mainGroup.children.forEach((group) => {
        const basePos = group.userData.basePos as { x: number; y: number; z: number } | undefined;
        const offset = group.userData.explodeOffset as { x: number; y: number; z: number } | undefined;
        if (basePos && offset) {
          group.position.set(
            basePos.x + offset.x * exp,
            basePos.y + offset.y * exp,
            basePos.z + offset.z * exp
          );
        }

        const id = group.userData.id;
        if (id === 'heart') {
          const bpmMult = goal === 'muscle_build' ? 7.2 : 6.0;
          const beat = 1.0 + Math.pow(Math.sin(elapsed * bpmMult), 4) * 0.12;
          group.scale.setScalar(beat);
        } else if (id === 'lungs') {
          const breath = 1.0 + Math.sin(elapsed * 1.6) * 0.06;
          group.scale.set(breath, 1.0 + Math.sin(elapsed * 1.6) * 0.03, breath);
        } else if (id === 'pectoralis') {
          const hypertrophy = goal === 'muscle_build' || goal === 'recomp' ? 1.18 : 1.0;
          group.scale.set(hypertrophy, hypertrophy, hypertrophy);
        }
      });

      if (bloodParticlesRef.current) {
        const attr = bloodParticlesRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          let y = attr.getY(i) + 0.04;
          if (y > 6.5) y = -2.5;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      if (sparkParticlesRef.current) {
        sparkParticlesRef.current.rotation.y = elapsed * 0.4;
      }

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

  // Apply system visibility, highlight state & render mode (Realistic / Hologram / X-Ray)
  useEffect(() => {
    if (!mainGroupRef.current) return;
    const selectedId = selectedStructure?.id;
    const hoveredId = hoveredStructure?.id;

    mainGroupRef.current.children.forEach((group) => {
      const sys = group.userData.system as AnatomySystemKey;
      const isVisible = sys ? activeSystems.has(sys) : true;
      group.visible = isVisible;
      if (!isVisible) return;

      const isFocused = group.userData.id === selectedId || group.userData.id === hoveredId;

      group.traverse((node) => {
        if (node instanceof THREE.Mesh && node.material) {
          const mat = node.material as THREE.MeshStandardMaterial;
          const defaultEmissive = (group.userData.emissive as number) ?? 0x111111;

          if (renderMode === 'hologram') {
            mat.wireframe = true;
            mat.emissive.setHex(isFocused ? 0x38bdf8 : 0x0284c7);
            mat.emissiveIntensity = isFocused ? 1.2 : 0.75;
            mat.opacity = 0.68;
            mat.transparent = true;
          } else if (renderMode === 'xray') {
            mat.wireframe = false;
            mat.emissive.setHex(isFocused ? 0x7dd3fc : 0x38bdf8);
            mat.emissiveIntensity = isFocused ? 0.9 : 0.4;
            mat.opacity = isFocused ? 0.85 : 0.28;
            mat.transparent = true;
          } else {
            mat.wireframe = false;
            mat.emissive.setHex(defaultEmissive);
            mat.emissiveIntensity = isFocused ? 0.85 : 0.28;
            mat.opacity = selectedId && !isFocused ? 0.72 : 1.0;
            mat.transparent = Boolean(selectedId && !isFocused);
          }
        }
      });
    });
  }, [activeSystems, renderMode, selectedStructure, hoveredStructure]);

  // Animated Cinematic 3D Reel Tour loop
  useEffect(() => {
    if (!isReelPlaying) return;

    const scene = REEL_STORYLINES[currentSceneIndex] || REEL_STORYLINES[0];
    targetCamLookRef.current.set(scene.cameraLook.x, scene.cameraLook.y, scene.cameraLook.z);
    targetCamDistRef.current = scene.cameraDistance;
    camAngleRef.current = { yaw: scene.yaw, pitch: scene.pitch };
    if (scene.audioCue) playAudioCue(scene.audioCue);

    const rafId = requestAnimationFrame(() => {
      setActiveSystems((prev) => {
        const next = new Set(prev);
        next.add(scene.systemKey);
        return next;
      });
      if (scene.targetStructureId) {
        const target = ANATOMY_STRUCTURES.find((s) => s.id === scene.targetStructureId);
        if (target) setSelectedStructure(target);
      }
      setReelProgress(0);
    });

    const stepMs = 100;
    const totalMs = scene.duration * 1000;
    let elapsedMs = 0;

    const interval = setInterval(() => {
      elapsedMs += stepMs;
      setReelProgress(Math.min(100, Math.round((elapsedMs / totalMs) * 100)));
      // Subtle orbital drift during tour scenes
      camAngleRef.current.yaw += 0.004;

      if (elapsedMs >= totalMs) {
        clearInterval(interval);
        if (currentSceneIndex + 1 < REEL_STORYLINES.length) {
          setCurrentSceneIndex((idx) => idx + 1);
        } else {
          setIsReelPlaying(false);
          setCurrentSceneIndex(0);
          setReelProgress(0);
        }
      }
    }, stepMs);

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(interval);
    };
  }, [isReelPlaying, currentSceneIndex]);

  const pickStructureAt = (clientX: number, clientY: number): AnatomicalStructure | null => {
    if (!containerRef.current || !cameraRef.current || !mainGroupRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);
    const intersects = raycaster.intersectObjects(mainGroupRef.current.children, true);

    for (const hit of intersects) {
      if (!(hit.object instanceof THREE.Mesh)) continue;
      let curr: THREE.Object3D | null = hit.object;
      while (curr && !curr.userData.id && curr !== mainGroupRef.current) {
        curr = curr.parent;
      }
      if (curr && curr.visible && curr.userData.id) {
        return ANATOMY_STRUCTURES.find((d) => d.id === curr?.userData.id) ?? null;
      }
    }
    return null;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    const found = pickStructureAt(e.clientX, e.clientY);
    if (found) {
      setIsReelPlaying(false);
      focusOnStructure(found);
    }
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (isDraggingRef.current) {
      const dx = clientX - prevPosRef.current.x;
      const dy = clientY - prevPosRef.current.y;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMovedRef.current = true;
      camAngleRef.current.yaw -= dx * 0.008;
      camAngleRef.current.pitch = Math.max(-0.85, Math.min(0.85, camAngleRef.current.pitch + dy * 0.008));
      prevPosRef.current = { x: clientX, y: clientY };
    } else if (!webglUnavailable) {
      const hovered = pickStructureAt(clientX, clientY);
      setHoveredStructure(hovered);
    }
  };

  const toggleSystem = (key: AnatomySystemKey) => {
    setActiveSystems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        if (next.size > 1) next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const activeRegion = selectedStructure || hoveredStructure;
  const currentGoalData = ANATOMY_JOURNEY_GOALS.find((g) => g.key === journeyGoal);

  return (
    <div className="flex flex-col gap-4 w-full bg-[#020610] p-4 rounded-2xl shadow-2xl">
      {/* Upper Control Strip: Search, Render Mode, Exploded View & Camera Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-900/50 bg-[#06101e] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 max-w-xs">
            <label htmlFor="anatomy-search" className="sr-only">
              Search anatomical structures or physiological systems
            </label>
            <Search className="w-3.5 h-3.5 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="anatomy-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search organs (heart, brain, alveoli...)"
              className="w-full rounded-xl border border-sky-800/60 bg-[#0b1b30] pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
            />
          </div>

          {/* Render Mode Switch */}
          <div className="flex items-center gap-1 rounded-xl bg-[#0b1b30] p-1 border border-sky-800/50" role="group" aria-label="Render mode">
            {([
              { id: 'realistic', label: 'Realistic', icon: <Eye className="w-3 h-3" /> },
              { id: 'hologram', label: 'Hologram', icon: <Sparkles className="w-3 h-3" /> },
              { id: 'xray', label: 'X-Ray', icon: <Layers className="w-3 h-3" /> },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setRenderMode(m.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  renderMode === m.id
                    ? 'bg-sky-500 text-slate-950 shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Exploded View & Reset */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="anatomy-explode" className="text-[11px] font-bold text-sky-300 whitespace-nowrap">
              Explode ({Math.round(explosionFactor * 100)}%)
            </label>
            <input
              id="anatomy-explode"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={explosionFactor}
              onChange={(e) => setExplosionFactor(Number(e.target.value))}
              className="w-24 accent-sky-400 cursor-pointer"
            />
          </div>
          <button
            type="button"
            onClick={resetCameraView}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-800/60 bg-[#0b1b30] px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-900/50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset View
          </button>
        </div>
      </div>

      {/* Quick Organ Picker Pills (also provides instant access in non-WebGL browsers) */}
      <div className="flex flex-wrap items-center gap-1.5 px-1">
        {filteredStructures.map((item) => {
          const isSelected = selectedStructure?.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setIsReelPlaying(false);
                focusOnStructure(item);
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                isSelected
                  ? 'bg-sky-500 border-sky-300 text-slate-950 shadow-sm'
                  : 'bg-[#0b1b30] border-sky-900/60 text-slate-300 hover:border-sky-500/60 hover:text-white'
              }`}
            >
              {item.name}
            </button>
          );
        })}
        {filteredStructures.length === 0 && (
          <span className="text-xs text-slate-400 italic">No structures matched &ldquo;{searchQuery}&rdquo;.</span>
        )}
      </div>

      {/* Main 3-Column Interactive Workspace */}
      <div className="flex flex-col lg:flex-row gap-0 rounded-2xl overflow-hidden border border-sky-900/50 bg-[#06101e] min-h-[560px]">
        {/* Left Control Panel */}
        <div className="w-full lg:w-72 flex-shrink-0 bg-[#06101e]/95 border-b lg:border-b-0 lg:border-r border-sky-900/40 flex flex-col">
          <div className="p-4 border-b border-sky-900/40">
            <h2 className="text-base font-black tracking-tight text-white flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse" />
              3D ANATOMY EXPLORER
            </h2>
            <p className="text-[11px] text-sky-400/80 font-mono mt-0.5">
              6 Physiological Systems · 12 Structures
            </p>
          </div>

          {/* System Layers */}
          <div className="p-3 border-b border-sky-900/30">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400">
                Anatomical Layers
              </p>
              <button
                type="button"
                onClick={() =>
                  setActiveSystems(
                    new Set(['skeleton', 'muscular', 'circulatory', 'nervous', 'respiratory', 'digestive'])
                  )
                }
                className="text-[10px] font-bold text-sky-300 hover:underline cursor-pointer"
              >
                Show All
              </button>
            </div>
            <div className="space-y-1.5">
              {ANATOMY_SYSTEMS.map((sys) => {
                const active = activeSystems.has(sys.key);
                return (
                  <button
                    key={sys.key}
                    type="button"
                    onClick={() => toggleSystem(sys.key)}
                    aria-pressed={active}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all text-left cursor-pointer"
                    style={{
                      background: active ? `rgba(${hexToRgbParts(sys.hex)}, 0.14)` : 'rgba(10,25,45,0.45)',
                      border: active ? `1px solid ${sys.color}` : '1px solid rgba(30,60,90,0.4)',
                    }}
                  >
                    <span className="text-sm">{sys.icon}</span>
                    <span className="text-xs font-semibold" style={{ color: active ? sys.color : '#94a3b8' }}>
                      {sys.label}
                    </span>
                    <span
                      className="ml-auto w-2 h-2 rounded-full"
                      style={{ backgroundColor: active ? sys.color : '#1e293b' }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Physiological State Overlay */}
          <div className="p-3 flex-1 overflow-y-auto">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400 mb-2">
              Metabolic State Overlay
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {ANATOMY_JOURNEY_GOALS.map((goal) => {
                const isSelected = journeyGoal === goal.key;
                return (
                  <button
                    key={goal.key}
                    type="button"
                    onClick={() => {
                      setJourneyGoal(isSelected ? 'none' : goal.key);
                      playAudioCue('click');
                    }}
                    className={`p-2 rounded-xl border flex items-center gap-1.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-sky-900/60 border-sky-400 shadow-sm'
                        : 'bg-[#0b1b30] border-sky-800/40 hover:bg-sky-900/40'
                    }`}
                  >
                    <span className="text-xs">{goal.icon}</span>
                    <span className="text-[11px] font-bold text-white leading-tight">{goal.label}</span>
                  </button>
                );
              })}
            </div>
            {currentGoalData && (
              <div className="mt-2.5 p-2.5 rounded-xl bg-sky-950/60 border border-sky-800/60 text-[11px] text-sky-200 leading-relaxed">
                <span className="font-bold" style={{ color: currentGoalData.color }}>
                  ● {currentGoalData.label}:
                </span>{' '}
                {currentGoalData.desc}
              </div>
            )}
          </div>
        </div>

        {/* Center 3D WebGL Canvas (+ Clean 2D Blueprint Fallback if WebGL unavailable) */}
        <div
          ref={containerRef}
          onClick={handleCanvasClick}
          onMouseDown={(e) => {
            isDraggingRef.current = true;
            dragMovedRef.current = false;
            prevPosRef.current = { x: e.clientX, y: e.clientY };
          }}
          onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
          onMouseUp={() => {
            isDraggingRef.current = false;
          }}
          onMouseLeave={() => {
            isDraggingRef.current = false;
            setHoveredStructure(null);
          }}
          onTouchStart={(e) => {
            if (e.touches[0]) {
              isDraggingRef.current = true;
              dragMovedRef.current = false;
              prevPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
          }}
          onTouchMove={(e) => {
            if (e.touches[0]) handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
          }}
          onTouchEnd={() => {
            isDraggingRef.current = false;
          }}
          onWheel={(e) => {
            targetCamDistRef.current = Math.max(4.2, Math.min(26, targetCamDistRef.current + e.deltaY * 0.01));
          }}
          className="flex-1 relative bg-[#020610] overflow-hidden min-h-[440px] cursor-grab active:cursor-grabbing select-none"
        >
          <div ref={mountRef} className="w-full h-full absolute inset-0" />

          {webglUnavailable && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#041022] to-[#020610]">
              <svg viewBox="0 0 220 340" className="w-44 h-64 mb-3 opacity-85" aria-hidden="true">
                <circle cx="110" cy="42" r="24" fill="none" stroke="#38bdf8" strokeWidth="2" />
                <line x1="110" y1="66" x2="110" y2="195" stroke="#dfceaa" strokeWidth="4" strokeDasharray="6 4" />
                <ellipse cx="90" cy="112" rx="22" ry="30" fill="#38bdf8" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="1.5" />
                <ellipse cx="130" cy="112" rx="22" ry="30" fill="#38bdf8" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="1.5" />
                <circle cx="118" cy="116" r="11" fill="#ef4444" fillOpacity="0.8" />
                <ellipse cx="95" cy="160" rx="18" ry="12" fill="#059669" fillOpacity="0.65" />
                <ellipse cx="125" cy="165" rx="14" ry="11" fill="#10b981" fillOpacity="0.65" />
                <rect x="80" y="185" width="60" height="22" rx="10" fill="none" stroke="#cbb790" strokeWidth="2" />
              </svg>
              <p className="text-xs font-bold text-sky-300">Interactive Blueprint Mode Active</p>
              <p className="text-[11px] text-slate-400 max-w-xs mt-1">
                Select any organ pill above or anatomical system layer on the left to inspect physiological details.
              </p>
            </div>
          )}

          {/* Floating Structure Callout Card */}
          {activeRegion && (
            <div className="absolute top-4 right-4 pointer-events-none bg-sky-950/90 border border-sky-400/60 p-3 rounded-2xl backdrop-blur-md max-w-xs shadow-xl">
              <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-sky-400">
                TARGET LOCKED · {activeRegion.system}
              </span>
              <h3 className="text-sm font-black text-white mt-0.5">{activeRegion.name}</h3>
              <p className="text-[11px] text-slate-300 mt-1">{activeRegion.description}</p>
            </div>
          )}

          {/* Live Reel Subtitle HUD when Reel Tour is Active */}
          {isReelPlaying && (
            <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-sky-400/50 bg-slate-950/90 p-3.5 backdrop-blur-md shadow-2xl">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-sky-400">
                  SCENE {currentSceneIndex + 1} / {REEL_STORYLINES.length} · {activeScene.title}
                </span>
                <span className="text-[10px] font-mono text-slate-400">{reelProgress}%</span>
              </div>
              <p className="text-xs font-semibold text-white">{activeScene.subtitle}</p>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-100"
                  style={{ width: `${reelProgress}%` }}
                />
              </div>
            </div>
          )}

          {!isReelPlaying && (
            <div className="absolute bottom-3 left-3 pointer-events-none rounded-lg bg-slate-950/75 border border-slate-800 px-2.5 py-1 text-[10px] text-slate-400">
              Drag to orbit · Scroll to zoom · Click any organ
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="w-full lg:w-80 flex-shrink-0 bg-[#06101e]/95 border-t lg:border-t-0 lg:border-l border-sky-900/40 flex flex-col">
          {selectedStructure ? (
            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-sky-950 border border-sky-800 text-sky-400">
                    {selectedStructure.system}
                  </span>
                  <h3 className="text-lg font-black text-white mt-1.5">{selectedStructure.name}</h3>
                </div>
                <button
                  type="button"
                  aria-label="Close anatomical structure details"
                  onClick={() => setSelectedStructure(null)}
                  className="w-7 h-7 rounded-full bg-sky-950 border border-sky-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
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
                <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-900/40">
                  <p className="text-[10px] font-mono font-bold text-indigo-300 uppercase mb-1">Anatomical Location</p>
                  <p className="leading-relaxed">{selectedStructure.location}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                  <p className="text-[10px] font-mono font-bold text-amber-300 uppercase mb-1.5">Clinical Facts</p>
                  <ul className="space-y-1.5 list-disc pl-4">
                    {selectedStructure.facts.map((fact, idx) => (
                      <li key={idx} className="leading-snug text-slate-300">
                        {fact}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 flex-1 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-sky-950/80 border border-sky-800/60 flex items-center justify-center text-2xl mb-3">
                🫁
              </div>
              <h3 className="text-sm font-bold text-white mb-1">Select Any Anatomical Structure</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Click an organ pill above, pick directly on the 3D body, or start the guided 3D tour below.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Cinematic Guided 3D Tour Suite */}
      <div className="w-full bg-[#06101e] border border-sky-900/40 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white text-lg font-bold shadow-lg shadow-sky-500/20">
            🎬
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Guided 3D Anatomical Story Tour</h3>
            <p className="text-xs text-slate-400">
              Automated camera sweeps across nervous, cardiac, pulmonary, digestive &amp; muscular systems.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isReelPlaying && (
            <>
              <button
                type="button"
                aria-label="Previous tour scene"
                onClick={() => setCurrentSceneIndex((i) => (i - 1 + REEL_STORYLINES.length) % REEL_STORYLINES.length)}
                className="p-2.5 rounded-xl bg-[#0b1b30] border border-sky-800/60 text-sky-200 hover:bg-sky-900/50 cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next tour scene"
                onClick={() => setCurrentSceneIndex((i) => (i + 1) % REEL_STORYLINES.length)}
                className="p-2.5 rounded-xl bg-[#0b1b30] border border-sky-800/60 text-sky-200 hover:bg-sky-900/50 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              if (isReelPlaying) {
                setIsReelPlaying(false);
              } else {
                setIsReelPlaying(true);
                playAudioCue('whoosh');
              }
            }}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold text-xs hover:from-sky-400 hover:to-indigo-500 transition-all shadow-lg shadow-sky-500/25 flex items-center gap-2 cursor-pointer"
          >
            {isReelPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isReelPlaying ? 'Pause 3D Tour' : 'Play Full 3D Tour'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Procedural Three.js Geometry Builders (All 12 Structures) ───────────────

function makeOrganGroup(spec: AnatomicalStructure): THREE.Group {
  const g = new THREE.Group();
  g.position.set(spec.center.x, spec.center.y, spec.center.z);
  g.userData = {
    id: spec.id,
    system: spec.system,
    emissive: spec.emissive,
    basePos: { ...spec.center },
    explodeOffset: { ...spec.explodeOffset },
  };
  return g;
}

function buildAllAnatomyGroups(parent: THREE.Group) {
  const byId = new Map(ANATOMY_STRUCTURES.map((s) => [s.id, s]));

  // 1. Skull
  const skullSpec = byId.get('skull')!;
  const skullGrp = makeOrganGroup(skullSpec);
  const skullMat = new THREE.MeshStandardMaterial({ color: skullSpec.color, roughness: 0.35, emissive: skullSpec.emissive, emissiveIntensity: 0.3 });
  const craniumGeo = new THREE.SphereGeometry(1.25, 28, 28);
  craniumGeo.scale(0.95, 1.15, 1.08);
  skullGrp.add(new THREE.Mesh(craniumGeo, skullMat));
  const jawGeo = new THREE.BoxGeometry(1.15, 0.75, 1.0);
  const jaw = new THREE.Mesh(jawGeo, skullMat);
  jaw.position.set(0, -0.85, 0.32);
  skullGrp.add(jaw);
  parent.add(skullGrp);

  // 2. Spine (24 vertebrae along physiological S-curve centered around center y=2.0, z=-0.5)
  const spineSpec = byId.get('spine')!;
  const spineGrp = makeOrganGroup(spineSpec);
  const vertGeo = new THREE.CylinderGeometry(0.3, 0.36, 0.2, 16);
  const vertMat = new THREE.MeshStandardMaterial({ color: spineSpec.color, roughness: 0.45, emissive: spineSpec.emissive, emissiveIntensity: 0.25 });
  for (let i = 0; i < 24; i++) {
    const localY = -2.8 + i * 0.26;
    const vert = new THREE.Mesh(vertGeo, vertMat);
    vert.position.set(0, localY, Math.sin((localY + 2) * 0.55) * 0.24);
    spineGrp.add(vert);
  }
  parent.add(spineGrp);

  // 3. Ribcage (sternum + 7 symmetric arched rib torus segments)
  const ribSpec = byId.get('ribcage')!;
  const ribGrp = makeOrganGroup(ribSpec);
  const ribMat = new THREE.MeshStandardMaterial({ color: ribSpec.color, roughness: 0.42, emissive: ribSpec.emissive, emissiveIntensity: 0.25 });
  const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.2, 0.18), ribMat);
  sternum.position.set(0, 0.2, 1.28);
  ribGrp.add(sternum);
  for (let r = 0; r < 7; r++) {
    const ry = 1.05 - r * 0.33;
    const radius = 1.2 + Math.sin((r / 6) * Math.PI) * 0.42;
    const ringGeo = new THREE.TorusGeometry(radius, 0.065, 10, 28, Math.PI * 1.45);
    const ring = new THREE.Mesh(ringGeo, ribMat);
    ring.position.set(0, ry, -0.05);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = -Math.PI * 0.22;
    ribGrp.add(ring);
  }
  parent.add(ribGrp);

  // 4. Pelvis (left/right iliac wings + pelvic ring)
  const pelvisSpec = byId.get('pelvis')!;
  const pelvisGrp = makeOrganGroup(pelvisSpec);
  const pelvisMat = new THREE.MeshStandardMaterial({ color: pelvisSpec.color, roughness: 0.45, emissive: pelvisSpec.emissive, emissiveIntensity: 0.25 });
  const pelvisRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.24, 14, 28), pelvisMat);
  pelvisRing.rotation.x = Math.PI / 2.2;
  pelvisRing.scale.set(1.25, 0.85, 1);
  pelvisGrp.add(pelvisRing);
  [-1.25, 1.25].forEach((sx) => {
    const wing = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.45, 0.3, 14), pelvisMat);
    wing.position.set(sx, 0.35, -0.1);
    wing.rotation.z = sx > 0 ? -0.55 : 0.55;
    pelvisGrp.add(wing);
  });
  parent.add(pelvisGrp);

  // 5. Heart
  const heartSpec = byId.get('heart')!;
  const heartGrp = makeOrganGroup(heartSpec);
  const heartMat = new THREE.MeshStandardMaterial({ color: heartSpec.color, roughness: 0.25, emissive: heartSpec.emissive, emissiveIntensity: 0.5 });
  const heartGeo = new THREE.SphereGeometry(0.72, 28, 28);
  heartGeo.scale(0.95, 1.22, 0.85);
  const heartMesh = new THREE.Mesh(heartGeo, heartMat);
  heartMesh.rotation.z = 0.28;
  heartGrp.add(heartMesh);
  parent.add(heartGrp);

  // 6. Aorta & Descending Arterial Trunk
  const aortaSpec = byId.get('aorta')!;
  const aortaGrp = makeOrganGroup(aortaSpec);
  const aortaMat = new THREE.MeshStandardMaterial({ color: aortaSpec.color, roughness: 0.28, emissive: aortaSpec.emissive, emissiveIntensity: 0.45 });
  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.3, 1.5, 0.45),
    new THREE.Vector3(-0.15, 2.35, 0.25),
    new THREE.Vector3(0.05, 2.1, -0.2),
    new THREE.Vector3(0.05, 0.4, -0.22),
    new THREE.Vector3(0.05, -2.5, -0.15),
  ]);
  aortaGrp.add(new THREE.Mesh(new THREE.TubeGeometry(aortaCurve, 32, 0.16, 12, false), aortaMat));
  parent.add(aortaGrp);

  // 7. Bilateral Lungs & Trachea
  const lungsSpec = byId.get('lungs')!;
  const lungsGrp = makeOrganGroup(lungsSpec);
  const lungMat = new THREE.MeshStandardMaterial({ color: lungsSpec.color, roughness: 0.38, emissive: lungsSpec.emissive, emissiveIntensity: 0.35 });
  const leftLungGeo = new THREE.SphereGeometry(0.85, 24, 24);
  leftLungGeo.scale(0.82, 1.5, 0.78);
  const leftLung = new THREE.Mesh(leftLungGeo, lungMat);
  leftLung.position.set(-0.95, 0, 0);
  const rightLung = new THREE.Mesh(leftLungGeo, lungMat);
  rightLung.scale.set(1.06, 1.05, 1.0);
  rightLung.position.set(0.95, 0.05, 0);
  const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 12), lungMat);
  trachea.position.set(0, 1.4, -0.05);
  lungsGrp.add(leftLung, rightLung, trachea);
  parent.add(lungsGrp);

  // 8. Brain (Dual Hemispheres + Cerebellum)
  const brainSpec = byId.get('brain')!;
  const brainGrp = makeOrganGroup(brainSpec);
  const brainMat = new THREE.MeshStandardMaterial({ color: brainSpec.color, roughness: 0.4, emissive: brainSpec.emissive, emissiveIntensity: 0.45 });
  const hemiGeo = new THREE.SphereGeometry(0.75, 24, 24);
  hemiGeo.scale(0.68, 0.92, 1.12);
  const leftHemi = new THREE.Mesh(hemiGeo, brainMat);
  leftHemi.position.set(-0.42, 0.1, 0);
  const rightHemi = new THREE.Mesh(hemiGeo, brainMat);
  rightHemi.position.set(0.42, 0.1, 0);
  const cerebellum = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 18), brainMat);
  cerebellum.scale.set(1.2, 0.65, 0.7);
  cerebellum.position.set(0, -0.58, -0.52);
  brainGrp.add(leftHemi, rightHemi, cerebellum);
  parent.add(brainGrp);

  // 9. Spinal Cord & Nerve Roots
  const cordSpec = byId.get('spinal_cord')!;
  const cordGrp = makeOrganGroup(cordSpec);
  const cordMat = new THREE.MeshStandardMaterial({ color: cordSpec.color, roughness: 0.3, emissive: cordSpec.emissive, emissiveIntensity: 0.65 });
  const cordMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 6.2, 12), cordMat);
  cordGrp.add(cordMesh);
  for (let n = -2.2; n <= 2.4; n += 0.55) {
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), cordMat);
    root.rotation.z = Math.PI / 2;
    root.position.set(0, n, 0.05);
    cordGrp.add(root);
  }
  parent.add(cordGrp);

  // 10. Stomach
  const stomachSpec = byId.get('stomach')!;
  const stomachGrp = makeOrganGroup(stomachSpec);
  const stomachMat = new THREE.MeshStandardMaterial({ color: stomachSpec.color, roughness: 0.32, emissive: stomachSpec.emissive, emissiveIntensity: 0.35 });
  const stomachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 0.7, -0.05),
    new THREE.Vector3(-0.15, 0.2, 0.18),
    new THREE.Vector3(0.35, -0.2, 0.15),
    new THREE.Vector3(-0.1, -0.55, 0.0),
  ]);
  stomachGrp.add(new THREE.Mesh(new THREE.TubeGeometry(stomachCurve, 24, 0.36, 16, false), stomachMat));
  parent.add(stomachGrp);

  // 11. Liver (Right & Left Hepatic Lobes)
  const liverSpec = byId.get('liver')!;
  const liverGrp = makeOrganGroup(liverSpec);
  const liverMat = new THREE.MeshStandardMaterial({ color: liverSpec.color, roughness: 0.3, emissive: liverSpec.emissive, emissiveIntensity: 0.35 });
  const rightLobe = new THREE.Mesh(new THREE.SphereGeometry(0.75, 22, 22), liverMat);
  rightLobe.scale.set(1.2, 0.72, 0.78);
  const leftLobe = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 18), liverMat);
  leftLobe.scale.set(1.1, 0.55, 0.65);
  leftLobe.position.set(0.65, 0.05, 0.05);
  liverGrp.add(rightLobe, leftLobe);
  parent.add(liverGrp);

  // 12. Pectoralis Major (Symmetric Chest Muscular Stratum)
  const pecSpec = byId.get('pectoralis')!;
  const pecGrp = makeOrganGroup(pecSpec);
  const pecMat = new THREE.MeshStandardMaterial({ color: pecSpec.color, roughness: 0.38, emissive: pecSpec.emissive, emissiveIntensity: 0.35 });
  const pecGeo = new THREE.SphereGeometry(0.72, 22, 22);
  pecGeo.scale(1.25, 0.78, 0.42);
  const leftPec = new THREE.Mesh(pecGeo, pecMat);
  leftPec.position.set(-0.85, 0, 0.4);
  leftPec.rotation.y = 0.25;
  const rightPec = new THREE.Mesh(pecGeo, pecMat);
  rightPec.position.set(0.85, 0, 0.4);
  rightPec.rotation.y = -0.25;
  pecGrp.add(leftPec, rightPec);
  parent.add(pecGrp);
}

function buildVascularParticleSystem(): THREE.Points {
  const count = 140;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 1.1;
    positions[i * 3 + 1] = -2.5 + Math.random() * 9;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size: 0.13, color: 0xef4444, transparent: true, opacity: 0.78 })
  );
}

function buildSynapticSparkSystem(): THREE.Points {
  const count = 90;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 1.8;
    positions[i * 3 + 1] = 7.4 + (Math.random() - 0.5) * 1.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size: 0.11, color: 0xfbbf24, transparent: true, opacity: 0.85 })
  );
}

function hexToRgbParts(hex: number | string): string {
  const num = typeof hex === 'number' ? hex : parseInt(hex.replace('#', ''), 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r},${g},${b}`;
}
