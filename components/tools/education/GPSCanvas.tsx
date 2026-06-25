'use client';

import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

interface GPSCanvasProps {
  step: number;
}

// Sub-component inside canvas to access useFrame loop
function SceneContent({ step }: GPSCanvasProps) {
  const earthRef = useRef<THREE.Mesh>(null);
  const orbitsRef = useRef<THREE.Group>(null);
  const atmosphereRef = useRef<THREE.Mesh>(null);

  // Animate rotation of Earth and satellite orbits
  useFrame((state: any) => {
    const time = state.clock.getElapsedTime();

    if (earthRef.current) {
      earthRef.current.rotation.y = time * 0.05;
    }

    if (orbitsRef.current) {
      orbitsRef.current.rotation.y = time * 0.02;
    }

    if (atmosphereRef.current) {
      atmosphereRef.current.rotation.y = time * 0.04;
    }
  });

  // Fixed satellite positions in orbit space
  const satellites = useMemo(() => [
    { pos: new THREE.Vector3(2.8, 1.5, 0), color: '#3b82f6' },
    { pos: new THREE.Vector3(-2.2, 2.2, 1.2), color: '#10b981' },
    { pos: new THREE.Vector3(1.2, -2.5, 2.0), color: '#f59e0b' },
    { pos: new THREE.Vector3(-1.8, -2.0, -2.2), color: '#8b5cf6' },
  ], []);

  // Target receiver position on Earth surface
  const receiverPos = useMemo(() => new THREE.Vector3(0, 1.5, 0), []);

  return (
    <>
      {/* Lights */}
      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={1.8} color="#ffffff" />
      <directionalLight position={[-5, -5, -5]} intensity={0.4} />
      <pointLight position={[-8, 4, 2]} intensity={0.6} color="#4f46e5" />

      {/* Atmospheric glow — slightly larger translucent sphere */}
      <mesh ref={atmosphereRef}>
        <sphereGeometry args={[1.65, 32, 32]} />
        <meshBasicMaterial color="#3b82f6" transparent opacity={0.07} side={THREE.BackSide} />
      </mesh>

      {/* Outer atmosphere rim */}
      <mesh>
        <sphereGeometry args={[1.72, 32, 32]} />
        <meshBasicMaterial color="#6366f1" transparent opacity={0.03} side={THREE.BackSide} />
      </mesh>

      {/* Earth Mesh — solid low-poly with ocean/land color bands */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[1.5, 32, 32]} />
        <meshPhongMaterial
          color="#1a3a6c"
          emissive="#0a1a3a"
          specular="#4f8fdd"
          shininess={30}
        />
      </mesh>

      {/* Land mass approximation layer */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[1.51, 16, 16]} />
        <meshBasicMaterial color="#2d5016" wireframe transparent opacity={0.15} />
      </mesh>

      {/* Receiver node (phone) on Earth surface */}
      <mesh position={receiverPos}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
      {/* Receiver glow ring */}
      {step >= 3 && (
        <mesh position={receiverPos} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.14, 0.22, 32]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Orbit paths & Satellites */}
      <group ref={orbitsRef}>
        {/* Draw Orbit Lines */}
        {satellites.map((sat, idx) => (
          <mesh key={`orbit-${idx}`} rotation={[idx * 0.4, idx * 0.2, 0]}>
            <ringGeometry args={[2.98, 3.02, 64]} />
            <meshBasicMaterial color="#475569" side={THREE.DoubleSide} transparent opacity={0.25} />
          </mesh>
        ))}

        {/* Satellites and Signals */}
        {satellites.map((sat, idx) => {
          const showSignal = step >= 1;
          const showLines = step >= 2;

          return (
            <group key={`sat-${idx}`} position={sat.pos}>
              {/* Satellite body */}
              <mesh>
                <boxGeometry args={[0.22, 0.17, 0.22]} />
                <meshStandardMaterial color={sat.color} roughness={0.2} metalness={0.9} />
              </mesh>
              {/* Solar panels */}
              <mesh position={[0.26, 0, 0]}>
                <boxGeometry args={[0.22, 0.05, 0.12]} />
                <meshStandardMaterial color="#0ea5e9" metalness={0.7} roughness={0.3} />
              </mesh>
              <mesh position={[-0.26, 0, 0]}>
                <boxGeometry args={[0.22, 0.05, 0.12]} />
                <meshStandardMaterial color="#0ea5e9" metalness={0.7} roughness={0.3} />
              </mesh>

              {/* Pulsing signal halo (Step 1+) */}
              {showSignal && (
                <SignalPulse color={sat.color} />
              )}

              {/* Triangulation Line to receiver (Step 2+) */}
              {showLines && (
                <LineSegment start={new THREE.Vector3(0, 0, 0)} end={receiverPos.clone().sub(sat.pos)} color={sat.color} />
              )}
            </group>
          );
        })}
      </group>
    </>
  );
}

// Pulsing signal wave sub-component
function SignalPulse({ color }: { color: string }) {
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame((state: any) => {
    const elapsed = state.clock.getElapsedTime();
    if (pulseRef.current) {
      const scale = 1 + (elapsed * 2) % 3;
      pulseRef.current.scale.set(scale, scale, scale);

      const mat = pulseRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - (scale - 1) / 3) * 0.3;
    }
  });

  return (
    <mesh ref={pulseRef}>
      <sphereGeometry args={[0.4, 16, 16]} />
      <meshBasicMaterial color={color} wireframe transparent opacity={0.2} depthWrite={false} />
    </mesh>
  );
}

// Simple line drawing helper
function LineSegment({ start, end, color }: { start: THREE.Vector3; end: THREE.Vector3; color: string }) {
  const points = useMemo(() => [start, end], [start, end]);
  const lineGeometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points]);

  return (
    <lineSegments geometry={lineGeometry}>
      <lineBasicMaterial color={color} linewidth={1.5} transparent opacity={0.8} />
    </lineSegments>
  );
}

export default function GPSCanvas({ step }: GPSCanvasProps) {
  return (
    <div className="h-[280px] sm:h-[320px] w-full bg-slate-950 rounded-2xl overflow-hidden relative border border-slate-800 shadow-inner">
      <Canvas camera={{ position: [0, 0, 6.2], fov: 45 }}>
        {/* Star field background */}
        <Stars radius={100} depth={50} count={3000} factor={4} saturation={0.6} fade speed={0.5} />

        <SceneContent step={step} />
        <OrbitControls enableZoom={false} autoRotate={false} />
      </Canvas>

      {/* Floating Info Badge overlay (Step 3) */}
      {step === 3 && (
        <div className="absolute bottom-3 left-3 bg-slate-900/90 border border-slate-800 p-2.5 rounded-xl text-[9px] font-mono text-slate-300 pointer-events-none space-y-0.5">
          <div className="text-indigo-400 font-bold flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span>Position Solved</span>
          </div>
          <div>Lat: 28.6139° N (Delhi)</div>
          <div>Lon: 77.2090° E</div>
          <div>Alt: 216m MSL</div>
          <div className="text-slate-500">Delay offset: -0.0003s</div>
        </div>
      )}

      {/* Step label */}
      <div className="absolute top-3 right-3 bg-slate-900/80 border border-slate-800 px-2 py-1 rounded-lg text-[9px] font-mono text-slate-400 pointer-events-none">
        {['Satellite Constellation', 'Signal Broadcast', 'Trilateration Active', 'Position Fixed'][step] ?? ''}
      </div>
    </div>
  );
}
