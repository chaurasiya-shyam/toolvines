'use client';

import React, { useMemo } from 'react';
import Globe3D from '@/components/tools/shared/Globe3D';
import * as THREE from 'three';

interface SatOrbiter {
  id: string;
  name: string;
  posEci: { x: number; y: number; z: number } | null;
  color: string;
  isMain: boolean;
}

interface SatelliteGlobe3DProps {
  satellitesData: SatOrbiter[];
  futureTrack: [number, number][]; // [lat, lon]
  pastTrack: [number, number][]; // [lat, lon]
}

// Inner scene coordinator to avoid rendering outside Canvas context
function GlobeScene({ satellitesData, futureTrack, pastTrack }: SatelliteGlobe3DProps) {
  const EARTH_RADIUS = 1.5;
  const SCALE_FACTOR = EARTH_RADIUS / 6378.137; // Scale km to canvas space

  // Convert lat/lon ground tracks to 3D Cartesian coordinates
  const futurePoints = useMemo(() => {
    const points: THREE.Vector3[] = [];
    futureTrack.forEach(([lat, lon]) => {
      const phi = (lat * Math.PI) / 180;
      const theta = (lon * Math.PI) / 180;
      const R = EARTH_RADIUS + 0.01; // project slightly above surface to prevent clipping
      points.push(
        new THREE.Vector3(
          R * Math.cos(phi) * Math.cos(theta),
          R * Math.sin(phi),
          -R * Math.cos(phi) * Math.sin(theta)
        )
      );
    });
    return points;
  }, [futureTrack]);

  const pastPoints = useMemo(() => {
    const points: THREE.Vector3[] = [];
    pastTrack.forEach(([lat, lon]) => {
      const phi = (lat * Math.PI) / 180;
      const theta = (lon * Math.PI) / 180;
      const R = EARTH_RADIUS + 0.01;
      points.push(
        new THREE.Vector3(
          R * Math.cos(phi) * Math.cos(theta),
          R * Math.sin(phi),
          -R * Math.cos(phi) * Math.sin(theta)
        )
      );
    });
    return points;
  }, [pastTrack]);

  // Buffer geometries for lines
  const futureLineGeo = useMemo(() => new THREE.BufferGeometry().setFromPoints(futurePoints), [futurePoints]);
  const pastLineGeo = useMemo(() => new THREE.BufferGeometry().setFromPoints(pastPoints), [pastPoints]);

  const futureLine = useMemo(() => {
    if (futurePoints.length === 0) return null;
    const mat = new THREE.LineBasicMaterial({
      color: "#06b6d4",
      linewidth: 2.5,
      transparent: true,
      opacity: 0.8
    });
    return new THREE.Line(futureLineGeo, mat);
  }, [futurePoints, futureLineGeo]);

  const pastLine = useMemo(() => {
    if (pastPoints.length === 0) return null;
    const mat = new THREE.LineBasicMaterial({
      color: "#ef4444",
      linewidth: 1.5,
      transparent: true,
      opacity: 0.6
    });
    return new THREE.Line(pastLineGeo, mat);
  }, [pastPoints, pastLineGeo]);

  return (
    <>
      {/* Earth sphere wireframe */}
      <mesh>
        <sphereGeometry args={[EARTH_RADIUS, 32, 32]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.8} />
      </mesh>
      <mesh>
        <sphereGeometry args={[EARTH_RADIUS, 24, 24]} />
        <meshBasicMaterial color="#334155" wireframe transparent opacity={0.35} />
      </mesh>

      {/* Orbit paths lines */}
      {futureLine && <primitive object={futureLine} />}
      {pastLine && <primitive object={pastLine} />}

      {/* Satellite Node indicators */}
      {satellitesData.map((sat) => {
        if (!sat.posEci) return null;
        
        const pos = new THREE.Vector3(
          sat.posEci.x * SCALE_FACTOR,
          sat.posEci.y * SCALE_FACTOR,
          sat.posEci.z * SCALE_FACTOR
        );

        return (
          <group key={sat.id} position={pos}>
            <mesh>
              <sphereGeometry args={[sat.isMain ? 0.06 : 0.04, 12, 12]} />
              <meshBasicMaterial color={sat.isMain ? '#22d3ee' : '#10b981'} />
            </mesh>
            {sat.isMain && (
              <mesh>
                <sphereGeometry args={[0.12, 8, 8]} />
                <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.25} />
              </mesh>
            )}
          </group>
        );
      })}
    </>
  );
}

export default function SatelliteGlobe3D({ satellitesData, futureTrack, pastTrack }: SatelliteGlobe3DProps) {
  return (
    <div className="w-full h-full relative">
      <Globe3D cameraPosition={[0, 0, 5]} autoRotate={false}>
        <GlobeScene satellitesData={satellitesData} futureTrack={futureTrack} pastTrack={pastTrack} />
      </Globe3D>
      
      <div className="absolute bottom-4 left-4 text-[9px] text-slate-500 font-mono pointer-events-none select-none">
        DRAG TO ROTATE • SCROLL TO ZOOM
      </div>
    </div>
  );
}
