'use client';

import React, { useRef, useState, useSyncExternalStore } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial, Sphere, Torus } from '@react-three/drei';
import * as THREE from 'three';

function subscribeToReducedMotion(callback: () => void) {
  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  mediaQuery.addEventListener('change', callback);
  return () => mediaQuery.removeEventListener('change', callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function HologramCore() {
  const groupRef = useRef<THREE.Group>(null!);
  const meshRef = useRef<THREE.Mesh>(null!);
  const ring1Ref = useRef<THREE.Mesh>(null!);
  const ring2Ref = useRef<THREE.Mesh>(null!);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    // Smooth cursor-tracking tilt
    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        state.pointer.x * 0.45,
        delta * 3.5
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -state.pointer.y * 0.4,
        delta * 3.5
      );
    }

    if (meshRef.current) {
      meshRef.current.rotation.y += delta * (hovered ? 0.9 : 0.4);
      meshRef.current.rotation.x += delta * (hovered ? 0.45 : 0.2);
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x = Math.sin(t * 0.5) * 0.6;
      ring1Ref.current.rotation.y += delta * 0.55;
      ring1Ref.current.rotation.z += delta * 0.25;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.x = Math.cos(t * 0.4) * 0.7;
      ring2Ref.current.rotation.y -= delta * 0.65;
      ring2Ref.current.rotation.z -= delta * 0.35;
    }
  });

  return (
    <group
      ref={groupRef}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Central Distorting AI Core */}
      <Float speed={2} rotationIntensity={1.2} floatIntensity={1.8}>
        <Sphere ref={meshRef} args={[1.35, 64, 64]}>
          <MeshDistortMaterial
            color={hovered ? '#6366f1' : '#3b82f6'}
            emissive="#1e1b4b"
            emissiveIntensity={0.6}
            roughness={0.15}
            metalness={0.85}
            distort={hovered ? 0.5 : 0.32}
            speed={hovered ? 3.5 : 2.0}
            wireframe={false}
          />
        </Sphere>
      </Float>

      {/* Outer Orbiting Cyber Rings */}
      <Torus ref={ring1Ref} args={[2.1, 0.035, 16, 100]}>
        <meshStandardMaterial
          color="#8b5cf6"
          emissive="#7c3aed"
          emissiveIntensity={0.8}
          roughness={0.2}
          metalness={0.9}
        />
      </Torus>

      <Torus ref={ring2Ref} args={[2.5, 0.025, 16, 100]}>
        <meshStandardMaterial
          color="#06b6d4"
          emissive="#0891b2"
          emissiveIntensity={0.8}
          roughness={0.2}
          metalness={0.9}
        />
      </Torus>

      {/* Floating Particle Shards around the core */}
      <group>
        {[-1.8, 1.8, -1.2, 1.5].map((x, i) => (
          <Float key={i} speed={3 + i} rotationIntensity={2} floatIntensity={2}>
            <mesh position={[x, (i % 2 === 0 ? 1 : -1) * 1.4, (i % 3) - 1]}>
              <octahedronGeometry args={[0.15, 0]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#06b6d4' : '#ec4899'}
                emissive={i % 2 === 0 ? '#06b6d4' : '#ec4899'}
                emissiveIntensity={0.9}
              />
            </mesh>
          </Float>
        ))}
      </group>
    </group>
  );
}

export function SceneContent() {
  const isReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  if (isReducedMotion) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="size-44 rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-400 p-1 shadow-2xl shadow-indigo-500/30">
          <div className="h-full w-full rounded-full bg-slate-950/80 backdrop-blur-md flex items-center justify-center">
            <span className="text-xs font-bold text-indigo-300">NeelStack 3D Core</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        camera={{ position: [0, 0, 5.5], fov: 45 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        dpr={[1, 2]}
      >
        <ambientLight intensity={0.9} />
        <directionalLight position={[10, 10, 5]} intensity={2.0} color="#8b5cf6" />
        <directionalLight position={[-10, -10, -5]} intensity={1.8} color="#06b6d4" />
        <pointLight position={[0, 0, 3]} intensity={1.5} color="#3b82f6" />
        <HologramCore />
      </Canvas>
    </div>
  );
}
