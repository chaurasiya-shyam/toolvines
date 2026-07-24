'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Calendar, Clock, Compass, Play, Pause, RefreshCw, MapPin, 
  Sun, Sunrise, Sunset, Timer, Sparkles, Info, Globe, ArrowRight,
  Zap, HelpCircle, Eye
} from 'lucide-react';
import * as THREE from 'three';
import { trackError } from '@/lib/analytics/tool-events';

const CITY_PRESETS = [
  { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
  { name: 'New York, US', lat: 40.7128, lon: -74.0060 },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503 },
  { name: 'New Delhi, India', lat: 28.6139, lon: 77.2090 },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093 },
  { name: 'Cairo, Egypt', lat: 30.0444, lon: 31.2357 },
  { name: 'Tromsø, Norway (Polar)', lat: 69.6492, lon: 18.9553 },
  { name: 'Reykjavik, Iceland', lat: 64.1466, lon: -21.9426 },
  { name: 'São Paulo, Brazil', lat: -23.5505, lon: -46.6333 },
  { name: 'Johannesburg, South Africa', lat: -26.2041, lon: 28.0473 },
];

const SEASONAL_PRESETS = [
  { name: 'Spring Equinox', date: '2026-03-20', time: '12:00', icon: '🌸', description: 'Equal day and night globally. Sun directly overhead at Equator.' },
  { name: 'Summer Solstice', date: '2026-06-21', time: '12:00', icon: '☀️', description: 'Northern Hemisphere maximum solar tilt. Longest day in the north.' },
  { name: 'Autumn Equinox', date: '2026-09-22', time: '12:00', icon: '🍁', description: 'Equal day and night globally. Sun directly overhead at Equator.' },
  { name: 'Winter Solstice', date: '2026-12-21', time: '12:00', icon: '❄️', description: 'Northern Hemisphere maximum tilt away. Shortest day in the north.' }
];

const MAP_THEMES = [
  { id: 'satellite', name: 'Satellite Imagery', icon: '🛰️', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attribution: 'Tiles &copy; Esri &mdash; Source: Esri, USDA, GeoEye, and GIS User Community' },
  { id: 'dark', name: 'Sleek Dark', icon: '🌑', url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', attribution: '&copy; OpenStreetMap &copy; CARTO' },
  { id: 'voyager', name: 'Voyager Light', icon: '🗺️', url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', attribution: '&copy; OpenStreetMap &copy; CARTO' },
  { id: 'osm', name: 'Classic Street', icon: '🌐', url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '&copy; OpenStreetMap contributors' }
];

const SPEED_MULTIPLIERS = [
  { label: 'Real-time', value: 1 / 3600, desc: 'Real time' },
  { label: '10m / sec', value: 1 / 6, desc: '10 minutes per second' },
  { label: '1h / sec', value: 1, desc: '1 hour per second' },
  { label: '1d / sec', value: 24, desc: '1 day per second' }
];

function calculateSolarMetrics(lat: number, lon: number, date: Date) {
  const latRad = (lat * Math.PI) / 180;
  
  const startOfYear = new Date(date.getFullYear(), 0, 1).getTime();
  const time = date.getTime();
  const dayOfYear = (time - startOfYear) / 86400000;
  
  const declinationDeg = 23.44 * Math.sin((360 / 365.25) * (dayOfYear - 80) * Math.PI / 180);
  const declinationRad = (declinationDeg * Math.PI) / 180;

  const B = (360 / 365.24) * (dayOfYear - 81) * Math.PI / 180;
  const EoT = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  const solarNoonUTC = 12 - lon / 15 - EoT / 60;

  const getHourAngle = (h0Deg: number) => {
    const h0Rad = (h0Deg * Math.PI) / 180;
    const cosH = (Math.sin(h0Rad) - Math.sin(latRad) * Math.sin(declinationRad)) /
                 (Math.cos(latRad) * Math.cos(declinationRad));
    if (cosH >= 1) return null; // Polar Night
    if (cosH <= -1) return 'polar_day'; // Polar Day
    return (Math.acos(cosH) * 180) / Math.PI;
  };

  const H_sunrise = getHourAngle(-0.833);
  
  let sunriseStr = '--:--';
  let sunsetStr = '--:--';
  let dayLengthStr = '--:--';
  let isPolarDay = false;
  let isPolarNight = false;

  const localOffset = -date.getTimezoneOffset() / 60;
  const toLocalString = (utcHours: number) => {
    let localHours = (utcHours + localOffset + 24) % 24;
    const h = Math.floor(localHours);
    const m = Math.floor((localHours - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  if (H_sunrise === 'polar_day') {
    isPolarDay = true;
    dayLengthStr = '24h 00m';
  } else if (H_sunrise === null) {
    isPolarNight = true;
    dayLengthStr = '00h 00m';
  } else {
    const sunriseUTC = solarNoonUTC - H_sunrise / 15;
    const sunsetUTC = solarNoonUTC + H_sunrise / 15;
    sunriseStr = toLocalString(sunriseUTC);
    sunsetStr = toLocalString(sunsetUTC);

    const lengthHours = (H_sunrise * 2) / 15;
    const lenH = Math.floor(lengthHours);
    const lenM = Math.floor((lengthHours - lenH) * 60);
    dayLengthStr = `${lenH}h ${lenM}m`;
  }

  // Golden Hour: Sun altitude between -4 and 6 degrees
  const H_6 = getHourAngle(6);
  const H_minus4 = getHourAngle(-4);
  let goldenHourStr = '--:-- - --:--';

  if (H_6 !== null && H_6 !== 'polar_day' && H_minus4 !== null && H_minus4 !== 'polar_day') {
    const startUTC = solarNoonUTC + H_6 / 15;
    const endUTC = solarNoonUTC + H_minus4 / 15;
    goldenHourStr = `${toLocalString(startUTC)} - ${toLocalString(endUTC)}`;
  } else if (isPolarDay) {
    goldenHourStr = 'N/A (24h Day)';
  } else if (isPolarNight) {
    goldenHourStr = 'N/A (Polar Night)';
  }

  // Blue Hour: Sun altitude between -6 and -4 degrees
  const H_minus6 = getHourAngle(-6);
  let blueHourStr = '--:-- - --:--';

  if (H_minus4 !== null && H_minus4 !== 'polar_day' && H_minus6 !== null && H_minus6 !== 'polar_day') {
    const startUTC = solarNoonUTC + H_minus4 / 15;
    const endUTC = solarNoonUTC + H_minus6 / 15;
    blueHourStr = `${toLocalString(startUTC)} - ${toLocalString(endUTC)}`;
  } else if (isPolarDay) {
    blueHourStr = 'N/A (24h Day)';
  } else if (isPolarNight) {
    blueHourStr = 'N/A (Polar Night)';
  }

  return {
    sunrise: sunriseStr,
    sunset: sunsetStr,
    dayLength: dayLengthStr,
    goldenHour: goldenHourStr,
    blueHour: blueHourStr,
    isPolarDay,
    isPolarNight
  };
}

function getSolarElevation(lat: number, lon: number, sunLat: number, sunLon: number) {
  const phi = (lat * Math.PI) / 180;
  const delta = (sunLat * Math.PI) / 180;
  const lambdaDiff = ((lon - sunLon) * Math.PI) / 180;
  const sinAlt = Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(lambdaDiff);
  return (Math.asin(Math.max(-1, Math.min(1, sinAlt))) * 180) / Math.PI;
}

function getGeodesicPath(lat1: number, lon1: number, lat2: number, lon2: number, numPoints = 60): [number, number][][] {
  const phi1 = (lat1 * Math.PI) / 180;
  const lambda1 = (lon1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const lambda2 = (lon2 * Math.PI) / 180;

  const cosD = Math.sin(phi1) * Math.sin(phi2) + Math.cos(phi1) * Math.cos(phi2) * Math.cos(lambda1 - lambda2);
  const d = Math.acos(Math.max(-1, Math.min(1, cosD)));

  if (d < 0.0001) {
    return [[[lat1, lon1], [lat2, lon2]]];
  }

  const sinD = Math.sin(d);
  const path: [number, number][] = [];

  for (let i = 0; i <= numPoints; i++) {
    const f = i / numPoints;
    const A = Math.sin((1 - f) * d) / sinD;
    const B = Math.sin(f * d) / sinD;

    const x = A * Math.cos(phi1) * Math.cos(lambda1) + B * Math.cos(phi2) * Math.cos(lambda2);
    const y = A * Math.cos(phi1) * Math.sin(lambda1) + B * Math.cos(phi2) * Math.sin(lambda2);
    const z = A * Math.sin(phi1) + B * Math.sin(phi2);

    const phiI = Math.atan2(z, Math.sqrt(x * x + y * y));
    const lambdaI = Math.atan2(y, x);

    let lonDeg = (lambdaI * 180) / Math.PI;
    lonDeg = ((lonDeg + 180) % 360);
    if (lonDeg < 0) lonDeg += 360;
    lonDeg -= 180;

    path.push([(phiI * 180) / Math.PI, lonDeg]);
  }

  const segments: [number, number][][] = [];
  let currentSegment: [number, number][] = [path[0]];

  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const curr = path[i];
    if (Math.abs(curr[1] - prev[1]) > 180) {
      segments.push(currentSegment);
      currentSegment = [curr];
    } else {
      currentSegment.push(curr);
    }
  }
  segments.push(currentSegment);

  return segments;
}

function getSunPopupHtml(lat: number, lon: number) {
  return `<div class="font-sans text-xs font-semibold select-none">
            <span class="text-amber-500 font-bold block mb-1 text-[11px] uppercase tracking-wider">Subsolar Point</span>
            Lat: ${lat.toFixed(2)}°<br>
            Lon: ${lon.toFixed(2)}°<br>
            <span class="text-slate-400 text-[10px] block mt-1">Point where Sun is directly at Zenith</span>
          </div>`;
}

function getMoonPopupHtml(lat: number, lon: number) {
  return `<div class="font-sans text-xs font-semibold select-none">
            <span class="text-indigo-400 font-bold block mb-1 text-[11px] uppercase tracking-wider">Antipodal Point</span>
            Lat: ${lat.toFixed(2)}°<br>
            Lon: ${lon.toFixed(2)}°<br>
            <span class="text-slate-400 text-[10px] block mt-1">Point experiencing Astronomical Midnight</span>
          </div>`;
}

function getLocationPopupHtml(name: string, lat: number, lon: number) {
  return `<div class="font-sans text-xs font-semibold select-none">
            <span class="text-indigo-400 font-bold block mb-1 text-[11px] uppercase tracking-wider">${name}</span>
            Lat: ${lat.toFixed(4)}°<br>
            Lon: ${lon.toFixed(4)}°
          </div>`;
}

/* ThreeJS 3D Earth Globe Subcomponent */
function ThreeGlobe({ 
  activeDate,
  activeCoordinates, 
  terminatorData, 
  selectedCity, 
  onSelectCoords,
  onFallbackTo2D
}: { 
  activeDate: Date;
  activeCoordinates: { lat: number; lon: number };
  terminatorData: { sunPos: { lat: number; lon: number } };
  selectedCity: string;
  onSelectCoords: (lat: number, lon: number) => void;
  onFallbackTo2D: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const earthGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const [webGlAvailable, setWebGlAvailable] = useState<boolean | null>(null);

  // WebGL Capability Check
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const hasGl = !!(
        window.WebGLRenderingContext && 
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
      );
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWebGlAvailable(hasGl);
    } catch (e) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWebGlAvailable(false);
    }
  }, []);

  // Dragging and Zooming states
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });
  const dragStartMousePosition = useRef({ x: 0, y: 0 });
  const globeRotation = useRef({ x: 0, y: -Math.PI / 2 });
  const zoomFactor = useRef(4.8);

  const EARTH_RADIUS = 1.6;

  const uniforms = useMemo(() => ({
    uDayTexture: { value: null as THREE.Texture | null },
    uNightTexture: { value: null as THREE.Texture | null },
    uSunDirection: { value: new THREE.Vector3(0, 0, 1) },
    uDayTextureLoaded: { value: false },
    uNightTextureLoaded: { value: false }
  }), []);

  // Update Sun Direction Vector on Date shift
  useEffect(() => {
    const sunLat = terminatorData.sunPos.lat;
    const sunLon = terminatorData.sunPos.lon;
    const latRad = (sunLat * Math.PI) / 180;
    const lonRad = (sunLon * Math.PI) / 180;

    const x = Math.cos(latRad) * Math.sin(lonRad);
    const y = Math.sin(latRad);
    const z = Math.cos(latRad) * Math.cos(lonRad);
    
    uniforms.uSunDirection.value.set(x, y, z);
  }, [terminatorData.sunPos, uniforms]);

  // Load Day & Night Earth maps
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    loader.load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg', (tex) => {
      uniforms.uDayTexture.value = tex;
      uniforms.uDayTextureLoaded.value = true;
    });

    loader.load('https://unpkg.com/three-globe/example/img/earth-night.jpg', (tex) => {
      uniforms.uNightTexture.value = tex;
      uniforms.uNightTextureLoaded.value = true;
    });
  }, [uniforms]);

  // Center Globe on Observer initially
  useEffect(() => {
    const latRad = (activeCoordinates.lat * Math.PI) / 180;
    const lonRad = (activeCoordinates.lon * Math.PI) / 180;
    
    globeRotation.current.y = -lonRad;
    globeRotation.current.x = latRad;

    if (earthGroupRef.current) {
      earthGroupRef.current.rotation.y = -lonRad;
      earthGroupRef.current.rotation.x = latRad;
    }
  }, []);


  // Render ThreeJS Scene
  useEffect(() => {
    if (!webGlAvailable || !canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = zoomFactor.current;
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvasRef.current,
        antialias: true,
        alpha: true
      });
    } catch (e) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWebGlAvailable(false);
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const earthGroup = new THREE.Group();
    earthGroup.rotation.x = globeRotation.current.x;
    earthGroup.rotation.y = globeRotation.current.y;
    earthGroupRef.current = earthGroup;
    scene.add(earthGroup);

    // Globe Mesh
    const earthGeom = new THREE.SphereGeometry(EARTH_RADIUS, 40, 40);
    const earthMat = new THREE.ShaderMaterial({
      precision: "mediump",
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        
        uniform sampler2D uDayTexture;
        uniform sampler2D uNightTexture;
        uniform vec3 uSunDirection;
        uniform bool uDayTextureLoaded;
        uniform bool uNightTextureLoaded;
        
        void main() {
          vec3 normal = normalize(vNormal);
          float intensity = dot(normal, normalize(uSunDirection));
          float blend = smoothstep(-0.12, 0.12, intensity);
          
          vec4 dayColor;
          if (uDayTextureLoaded) {
            dayColor = texture2D(uDayTexture, vUv);
          } else {
            dayColor = vec4(0.08, 0.22, 0.52, 1.0);
          }
          
          vec4 nightColor;
          if (uNightTextureLoaded) {
            nightColor = texture2D(uNightTexture, vUv);
          } else {
            nightColor = vec4(0.01, 0.01, 0.03, 1.0);
          }
          
          gl_FragColor = mix(nightColor, dayColor, blend);
        }
      `,
      uniforms: uniforms
    });
    const earthMesh = new THREE.Mesh(earthGeom, earthMat);
    earthGroup.add(earthMesh);

    // Atmospheric Glow Mesh
    const atmosphereGeom = new THREE.SphereGeometry(EARTH_RADIUS * 1.025, 40, 40);
    const atmosphereMat = new THREE.ShaderMaterial({
      precision: "mediump",
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          vec3 normal = normalize(vNormal);
          float intensity = pow(0.65 - dot(normal, vec3(0, 0, 1.0)), 2.2);
          gl_FragColor = vec4(0.35, 0.58, 0.95, 1.0) * intensity;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeom, atmosphereMat);
    scene.add(atmosphereMesh);

    // Dynamic Helpers inside the Earth space
    const markersGroup = new THREE.Group();
    earthGroup.add(markersGroup);

    // Pin representing observer
    const obsGeo = new THREE.SphereGeometry(0.022, 16, 16);
    const obsMat = new THREE.MeshBasicMaterial({ color: 0x6366f1 });
    const obsMesh = new THREE.Mesh(obsGeo, obsMat);
    markersGroup.add(obsMesh);

    // Sun subsolar helper
    const sunGeo = new THREE.SphereGeometry(0.035, 16, 16);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    markersGroup.add(sunMesh);

    // Moon antipode helper
    const moonGeo = new THREE.SphereGeometry(0.03, 16, 16);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    markersGroup.add(moonMesh);

    // Geodesic radiation curve
    const lineMat = new THREE.LineDashedMaterial({
      color: 0xf59e0b,
      dashSize: 0.05,
      gapSize: 0.03
    });
    let lineMesh = new THREE.Line();
    markersGroup.add(lineMesh);

    // Stars spacefield
    const starsGeometry = new THREE.BufferGeometry();
    const starsCount = 1500;
    const starPositions = new Float32Array(starsCount * 3);
    for (let i = 0; i < starsCount * 3; i += 3) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = 25 + Math.random() * 10;
      starPositions[i] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i + 1] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i + 2] = r * Math.cos(phi);
    }
    starsGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starsMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.08,
      transparent: true,
      opacity: 0.7
    });
    const starField = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(starField);

    // Animation Loop
    let animationFrameId: number;
    const animate = () => {
      starField.rotation.y += 0.0001;

      // Update positions of markers
      const oLatRad = (activeCoordinates.lat * Math.PI) / 180;
      const oLonRad = (activeCoordinates.lon * Math.PI) / 180;
      const rO = EARTH_RADIUS + 0.01;
      obsMesh.position.set(
        rO * Math.cos(oLatRad) * Math.sin(oLonRad),
        rO * Math.sin(oLatRad),
        rO * Math.cos(oLatRad) * Math.cos(oLonRad)
      );

      const sLat = terminatorData.sunPos.lat;
      const sLon = terminatorData.sunPos.lon;
      const sLatRad = (sLat * Math.PI) / 180;
      const sLonRad = (sLon * Math.PI) / 180;
      const rS = EARTH_RADIUS + 0.015;
      sunMesh.position.set(
        rS * Math.cos(sLatRad) * Math.sin(sLonRad),
        rS * Math.sin(sLatRad),
        rS * Math.cos(sLatRad) * Math.cos(sLonRad)
      );

      const aLat = -sLat;
      let aLon = sLon + 180;
      if (aLon > 180) aLon -= 360;
      const aLatRad = (aLat * Math.PI) / 180;
      const aLonRad = (aLon * Math.PI) / 180;
      const rA = EARTH_RADIUS + 0.012;
      moonMesh.position.set(
        rA * Math.cos(aLatRad) * Math.sin(aLonRad),
        rA * Math.sin(aLatRad),
        rA * Math.cos(aLatRad) * Math.cos(aLonRad)
      );

      // Geodesic curve update
      markersGroup.remove(lineMesh);
      const points3D: THREE.Vector3[] = [];
      const segments = getGeodesicPath(activeCoordinates.lat, activeCoordinates.lon, sLat, sLon);
      segments.forEach((seg) => {
        seg.forEach(([lat, lon]) => {
          const latR = (lat * Math.PI) / 180;
          const lonR = (lon * Math.PI) / 180;
          const rL = EARTH_RADIUS + 0.008;
          points3D.push(new THREE.Vector3(
            rL * Math.cos(latR) * Math.sin(lonR),
            rL * Math.sin(latR),
            rL * Math.cos(latR) * Math.cos(lonR)
          ));
        });
      });
      if (points3D.length >= 2) {
        const lineGeom = new THREE.BufferGeometry().setFromPoints(points3D);
        lineMesh = new THREE.Line(lineGeom, lineMat);
        lineMesh.computeLineDistances();
        markersGroup.add(lineMesh);
      }

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(containerRef.current);

    const handleCanvasClick = (e: MouseEvent) => {
      const deltaX = Math.abs(e.clientX - dragStartMousePosition.current.x);
      const deltaY = Math.abs(e.clientY - dragStartMousePosition.current.y);
      if (deltaX > 5 || deltaY > 5) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), camera);
      const intersects = raycaster.intersectObject(earthMesh);

      if (intersects.length > 0) {
        const localPoint = intersects[0].point.clone().applyMatrix4(earthGroup.matrixWorld.clone().invert());
        const p = localPoint.normalize();
        const clickedLat = Math.asin(p.y) * 180 / Math.PI;
        const clickedLon = Math.atan2(p.x, p.z) * 180 / Math.PI;
        onSelectCoords(clickedLat, clickedLon);
      }
    };
    renderer.domElement.addEventListener('click', handleCanvasClick);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (renderer.domElement) {
        renderer.domElement.removeEventListener('click', handleCanvasClick);
      }
      renderer.dispose();
    };
  }, [webGlAvailable, activeCoordinates, terminatorData.sunPos, uniforms, onSelectCoords]);

  if (webGlAvailable === null) {
    return (
      <div className="h-full w-full bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-400">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin mb-2" />
        <span className="text-xs font-mono">Initializing 3D view...</span>
      </div>
    );
  }

  if (!webGlAvailable) {
    return (
      <div className="h-full w-full bg-slate-950 flex flex-col items-center justify-center p-8 text-center space-y-4 border border-slate-900 rounded-3xl">
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-full w-fit mx-auto">
          <Info className="h-8 w-8" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-white">WebGL Unsupported</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
            Your browser does not support WebGL graphics. Please switch back to the 2D Map or enable hardware acceleration.
          </p>
        </div>
        <button
          onClick={onFallbackTo2D}
          className="px-4 py-2 bg-indigo-500/15 border border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-300 text-xs font-bold rounded-xl cursor-pointer transition-all"
        >
          Return to 2D Map
        </button>
      </div>
    );
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    isDragging.current = true;
    previousMousePosition.current = { x: e.clientX, y: e.clientY };
    dragStartMousePosition.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return;
    const deltaX = e.clientX - previousMousePosition.current.x;
    const deltaY = e.clientY - previousMousePosition.current.y;
    
    globeRotation.current.y += deltaX * 0.005;
    globeRotation.current.x = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, globeRotation.current.x + deltaY * 0.005));
    
    previousMousePosition.current = { x: e.clientX, y: e.clientY };

    if (earthGroupRef.current) {
      earthGroupRef.current.rotation.y = globeRotation.current.y;
      earthGroupRef.current.rotation.x = globeRotation.current.x;
    }
  };

  const handlePointerUp = () => {
    isDragging.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    zoomFactor.current = Math.max(2.8, Math.min(8.0, zoomFactor.current + e.deltaY * 0.004));
    if (cameraRef.current) {
      cameraRef.current.position.z = zoomFactor.current;
    }
  };

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full relative cursor-grab active:cursor-grabbing select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute bottom-4 left-4 bg-slate-950/70 border border-slate-900/50 backdrop-blur-md px-2.5 py-1.5 rounded-xl pointer-events-none z-20 flex items-center gap-1.5 text-[9.5px] font-medium text-slate-400 tracking-wide">
        <Eye className="w-3.5 h-3.5 text-indigo-400" />
        <span>Drag to rotate. Scroll to zoom. Click globe to select coordinate.</span>
      </div>
    </div>
  );
}

export default function EarthDayNightSimulator() {
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeDate, setActiveDate] = useState<Date>(() => new Date('2026-06-21T12:00:00'));
  const [speedVal, setSpeedVal] = useState<number>(1); // hours per second
  const [selectedTheme, setSelectedTheme] = useState<string>('satellite');
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');

  const [selectedCity, setSelectedCity] = useState<string>('New Delhi, India');
  const [customLat, setCustomLat] = useState<string>('28.6139');
  const [customLon, setCustomLon] = useState<string>('77.2090');

  // Leaflet references
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const LRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const terminatorLayerRef = useRef<any>(null);
  const twilightRingRef = useRef<any>(null);
  const subsolarMarkerRef = useRef<any>(null);
  const antipodeMarkerRef = useRef<any>(null);
  const selectedLocationMarkerRef = useRef<any>(null);
  const geodesicLineGroupRef = useRef<any>(null);

  // Setup Leaflet CSS dynamically
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.onload = () => {
        import('leaflet').then((L) => {
          LRef.current = L;
          setLeafletLoaded(true);
        });
      };
      link.onerror = () => {
        import('leaflet').then((L) => {
          LRef.current = L;
          setLeafletLoaded(true);
        });
      };
      document.head.appendChild(link);

      return () => {
        if (document.head.contains(link)) {
          document.head.removeChild(link);
        }
      };
    }
  }, []);

  // Browser location detector
  const useBrowserLocation = () => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSelectedCity('Custom Location');
          setCustomLat(pos.coords.latitude.toFixed(4));
          setCustomLon(pos.coords.longitude.toFixed(4));
          if (mapRef.current) {
            mapRef.current.setView([pos.coords.latitude, pos.coords.longitude], 4);
          }
        },
        (err) => {
          trackError('day-night-simulator', `Geolocation failed: ${err.message}`);
        }
      );
    }
  };

  // Time propagation loop
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setActiveDate((prev) => {
        const deltaMs = speedVal * 3600000 * 0.1; // speedVal hours/sec updated at 100ms interval
        return new Date(prev.getTime() + deltaMs);
      });
    }, 100);
    return () => clearInterval(interval);
  }, [isPlaying, speedVal]);

  // Clean up Leaflet on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  const activeCoordinates = useMemo(() => {
    if (selectedCity === 'Custom Location') {
      const lat = parseFloat(customLat) || 0;
      const lon = parseFloat(customLon) || 0;
      return { lat, lon };
    }
    const preset = CITY_PRESETS.find((c) => c.name === selectedCity);
    return preset ? { lat: preset.lat, lon: preset.lon } : { lat: 28.6139, lon: 77.2090 };
  }, [selectedCity, customLat, customLon]);

  const solarMetrics = useMemo(() => {
    const { lat, lon } = activeCoordinates;
    return calculateSolarMetrics(lat, lon, activeDate);
  }, [activeCoordinates, activeDate]);

  // Solar position and terminator coordinate calculations
  const terminatorData = useMemo(() => {
    const time = activeDate.getTime();
    const startOfYear = new Date(activeDate.getFullYear(), 0, 1).getTime();
    const dayOfYear = (time - startOfYear) / 86400000;
    
    const declination = 23.44 * Math.sin((360 / 365.25) * (dayOfYear - 80) * Math.PI / 180);

    const hours = activeDate.getUTCHours() + activeDate.getUTCMinutes() / 60 + activeDate.getUTCSeconds() / 3600;
    const B = (360 / 365.24) * (dayOfYear - 81) * Math.PI / 180;
    const EoT = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const sunLon = 180 - (hours / 24) * 360 - (EoT / 4);

    const sunPos = { lat: declination, lon: ((sunLon + 180) % 360) - 180 };

    const termPoints: [number, number][] = [];
    const sunLatRad = sunPos.lat * Math.PI / 180;
    const sunLonRad = sunPos.lon * Math.PI / 180;
    const denom = Math.tan(sunLatRad) === 0 ? 1e-10 : Math.tan(sunLatRad);

    for (let lonDeg = -180; lonDeg <= 180; lonDeg += 2) {
      const lonRad = lonDeg * Math.PI / 180;
      const latRad = Math.atan(-Math.cos(lonRad - sunLonRad) / denom);
      termPoints.push([latRad * 180 / Math.PI, lonDeg]);
    }

    const isNorthDark = sunPos.lat < 0;
    const poleLat = isNorthDark ? 90 : -90;
    const nightPolyPoints: [number, number][] = [
      [termPoints[0][0], -180],
      ...termPoints,
      [termPoints[termPoints.length - 1][0], 180],
      [poleLat, 180],
      [poleLat, -180],
      [termPoints[0][0], -180]
    ];

    return {
      sunPos,
      termPoints,
      nightPolyPoints
    };
  }, [activeDate]);

  const solarElevation = useMemo(() => {
    return getSolarElevation(activeCoordinates.lat, activeCoordinates.lon, terminatorData.sunPos.lat, terminatorData.sunPos.lon);
  }, [activeCoordinates, terminatorData]);

  const zenithAngle = useMemo(() => {
    return Math.max(0, 90 - solarElevation);
  }, [solarElevation]);

  const subsolarDistance = useMemo(() => {
    const lat1 = (activeCoordinates.lat * Math.PI) / 180;
    const lon1 = (activeCoordinates.lon * Math.PI) / 180;
    const lat2 = (terminatorData.sunPos.lat * Math.PI) / 180;
    const lon2 = (terminatorData.sunPos.lon * Math.PI) / 180;

    const cosD = Math.sin(lat1) * Math.sin(lat2) + Math.cos(lat1) * Math.cos(lat2) * Math.cos(lon1 - lon2);
    const d = Math.acos(Math.max(-1, Math.min(1, cosD)));
    const distanceKm = 6371 * d;
    const distanceMiles = distanceKm * 0.621371;
    return { km: distanceKm, miles: distanceMiles };
  }, [activeCoordinates, terminatorData]);

  const nextEvent = useMemo(() => {
    if (solarMetrics.isPolarDay || solarMetrics.isPolarNight) return null;
    if (solarMetrics.sunrise === '--:--' || solarMetrics.sunset === '--:--') return null;

    try {
      const parseTimeToDate = (timeStr: string) => {
        const [h, m] = timeStr.split(':').map(Number);
        const d = new Date(activeDate);
        d.setHours(h, m, 0, 0);
        return d;
      };

      const sunriseDate = parseTimeToDate(solarMetrics.sunrise);
      const sunsetDate = parseTimeToDate(solarMetrics.sunset);

      const getDiffStr = (targetDate: Date) => {
        let diffMs = targetDate.getTime() - activeDate.getTime();
        if (diffMs < 0) {
          diffMs += 24 * 60 * 60 * 1000;
        }
        const diffH = Math.floor(diffMs / 3600000);
        const diffM = Math.floor((diffMs % 3600000) / 60000);
        return `${diffH}h ${diffM}m`;
      };

      const isDay = solarElevation > 0;
      if (isDay) {
        return {
          type: 'Sunset',
          timeStr: solarMetrics.sunset,
          countdown: getDiffStr(sunsetDate)
        };
      } else {
        return {
          type: 'Sunrise',
          timeStr: solarMetrics.sunrise,
          countdown: getDiffStr(sunriseDate)
        };
      }
    } catch {
      return null;
    }
  }, [solarMetrics, activeDate, solarElevation]);

  // Leaflet map renderer (Runs when viewMode is '2d')
  useEffect(() => {
    if (viewMode !== '2d') {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      if (leafletLoaded) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLeafletLoaded(false);
      }
      tileLayerRef.current = null;
      terminatorLayerRef.current = null;
      twilightRingRef.current = null;
      subsolarMarkerRef.current = null;
      antipodeMarkerRef.current = null;
      selectedLocationMarkerRef.current = null;
      geodesicLineGroupRef.current = null;
      return;
    }

    if (typeof window === 'undefined') return;

    const runSetup = () => {
      if (!LRef.current || !mapContainerRef.current) return;
      const L = LRef.current;
      setLeafletLoaded(true);

      // Initialize Map
      if (!mapRef.current) {
        const map = L.map(mapContainerRef.current, {
          zoomControl: true,
          attributionControl: true
        }).setView([15, 0], 2);

        map.on('click', (e: any) => {
          const { lat, lng } = e.latlng;
          if (lat < -90 || lat > 90) return;
          let normalizedLng = ((lng + 180) % 360);
          if (normalizedLng < 0) normalizedLng += 360;
          normalizedLng -= 180;

          setSelectedCity('Custom Location');
          setCustomLat(lat.toFixed(4));
          setCustomLon(normalizedLng.toFixed(4));
        });

        mapRef.current = map;
        setTimeout(() => {
          map.invalidateSize();
        }, 100);
      }

      const map = mapRef.current;

      // Update Tile Layer smoothly (avoid remove/add loop)
      const themeConfig = MAP_THEMES.find((t) => t.id === selectedTheme) || MAP_THEMES[0];
      if (!tileLayerRef.current) {
        tileLayerRef.current = L.tileLayer(themeConfig.url, {
          attribution: themeConfig.attribution
        }).addTo(map);
      } else if (tileLayerRef.current._url !== themeConfig.url) {
        tileLayerRef.current.setUrl(themeConfig.url);
      }

      // Draw Shaded Night Terminator Overlay smoothly
      if (!terminatorLayerRef.current) {
        terminatorLayerRef.current = L.polygon(terminatorData.nightPolyPoints, {
          color: '#000000',
          fillColor: '#000000',
          fillOpacity: selectedTheme === 'dark' ? 0.35 : 0.50,
          stroke: false,
          interactive: false
        }).addTo(map);
      } else {
        terminatorLayerRef.current.setLatLngs(terminatorData.nightPolyPoints);
        terminatorLayerRef.current.setStyle({
          fillOpacity: selectedTheme === 'dark' ? 0.35 : 0.50
        });
      }

      // Draw Glowing Twilight Ring smoothly
      if (!twilightRingRef.current) {
        twilightRingRef.current = L.polyline(terminatorData.termPoints, {
          color: '#f59e0b',
          weight: 3,
          opacity: 0.75,
          interactive: false
        }).addTo(map);
      } else {
        twilightRingRef.current.setLatLngs(terminatorData.termPoints);
      }

      // Draw Subsolar Marker (Sun) smoothly
      const sunIconHtml = `<div class="relative flex items-center justify-center">
                 <div class="absolute w-7 h-7 bg-amber-400 animate-ping rounded-full opacity-60"></div>
                 <div class="w-5.5 h-5.5 bg-amber-300 border-2 border-white rounded-full shadow-lg flex items-center justify-center text-xs select-none">☀️</div>
               </div>`;
      if (!subsolarMarkerRef.current) {
        const sunIcon = L.divIcon({
          className: 'custom-sun-marker',
          html: sunIconHtml,
          iconSize: [28, 28]
        });
        subsolarMarkerRef.current = L.marker([terminatorData.sunPos.lat, terminatorData.sunPos.lon], { icon: sunIcon })
          .bindPopup(getSunPopupHtml(terminatorData.sunPos.lat, terminatorData.sunPos.lon))
          .addTo(map);
      } else {
        subsolarMarkerRef.current.setLatLng([terminatorData.sunPos.lat, terminatorData.sunPos.lon]);
        subsolarMarkerRef.current.setPopupContent(getSunPopupHtml(terminatorData.sunPos.lat, terminatorData.sunPos.lon));
      }

      // Draw Antipodal Marker (Moon) smoothly
      let antiLon = terminatorData.sunPos.lon + 180;
      if (antiLon > 180) antiLon -= 360;
      const antipodeLat = -terminatorData.sunPos.lat;
      const moonIconHtml = `<div class="relative flex items-center justify-center">
                 <div class="absolute w-7 h-7 bg-slate-500 animate-pulse rounded-full opacity-40"></div>
                 <div class="w-5.5 h-5.5 bg-slate-900 border-2 border-slate-400 rounded-full shadow-lg flex items-center justify-center text-xs select-none">🌙</div>
               </div>`;
      if (!antipodeMarkerRef.current) {
        const moonIcon = L.divIcon({
          className: 'custom-moon-marker',
          html: moonIconHtml,
          iconSize: [28, 28]
        });
        antipodeMarkerRef.current = L.marker([antipodeLat, antiLon], { icon: moonIcon })
          .bindPopup(getMoonPopupHtml(antipodeLat, antiLon))
          .addTo(map);
      } else {
        antipodeMarkerRef.current.setLatLng([antipodeLat, antiLon]);
        antipodeMarkerRef.current.setPopupContent(getMoonPopupHtml(antipodeLat, antiLon));
      }

      // Draw Selected Location Marker smoothly
      const locationIconHtml = `<div class="relative flex items-center justify-center">
                 <div class="absolute w-5 h-5 bg-indigo-500 rounded-full opacity-45 animate-ping"></div>
                 <div class="w-4 h-4 bg-indigo-400 border-2 border-white rounded-full shadow-lg flex items-center justify-center text-[10px]">📍</div>
               </div>`;
      if (!selectedLocationMarkerRef.current) {
        const locationIcon = L.divIcon({
          className: 'custom-location-marker',
          html: locationIconHtml,
          iconSize: [22, 22]
        });
        selectedLocationMarkerRef.current = L.marker([activeCoordinates.lat, activeCoordinates.lon], { icon: locationIcon })
          .bindPopup(getLocationPopupHtml(selectedCity, activeCoordinates.lat, activeCoordinates.lon))
          .addTo(map);
      } else {
        selectedLocationMarkerRef.current.setLatLng([activeCoordinates.lat, activeCoordinates.lon]);
        selectedLocationMarkerRef.current.setPopupContent(getLocationPopupHtml(selectedCity, activeCoordinates.lat, activeCoordinates.lon));
      }

      // Draw Geodesic Line smoothly
      if (geodesicLineGroupRef.current) {
        map.removeLayer(geodesicLineGroupRef.current);
      }
      const segments = getGeodesicPath(activeCoordinates.lat, activeCoordinates.lon, terminatorData.sunPos.lat, terminatorData.sunPos.lon);
      const group = L.featureGroup();
      segments.forEach((seg) => {
        L.polyline(seg, {
          color: '#fbbf24',
          dashArray: '5, 6',
          weight: 2,
          opacity: 0.8,
          interactive: false
        }).addTo(group);
      });
      group.addTo(map);
      geodesicLineGroupRef.current = group;
    };

    if (LRef.current) {
      runSetup();
    } else {
      const interval = setInterval(() => {
        if (LRef.current) {
          runSetup();
          clearInterval(interval);
        }
      }, 100);
      return () => clearInterval(interval);
    }

  }, [viewMode, selectedTheme, activeCoordinates, terminatorData]);

  // Sync Input States with activeDate
  const simDateStr = useMemo(() => {
    const year = activeDate.getFullYear();
    const month = String(activeDate.getMonth() + 1).padStart(2, '0');
    const day = String(activeDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, [activeDate]);

  const simTimeStr = useMemo(() => {
    const hours = String(activeDate.getHours()).padStart(2, '0');
    const minutes = String(activeDate.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }, [activeDate]);

  const sliderHourVal = useMemo(() => {
    return activeDate.getHours() + activeDate.getMinutes() / 60 + activeDate.getSeconds() / 3600;
  }, [activeDate]);

  const handleDateChange = (val: string) => {
    if (!val) return;
    const [year, month, day] = val.split('-').map(Number);
    setActiveDate((prev) => {
      const next = new Date(prev);
      next.setFullYear(year, month - 1, day);
      return next;
    });
  };

  const handleTimeChange = (val: string) => {
    if (!val) return;
    const [hours, minutes] = val.split(':').map(Number);
    setActiveDate((prev) => {
      const next = new Date(prev);
      next.setHours(hours, minutes, 0, 0);
      return next;
    });
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setActiveDate((prev) => {
      const next = new Date(prev);
      const h = Math.floor(val);
      const m = Math.floor((val - h) * 60);
      const s = Math.floor(((val - h) * 60 - m) * 60);
      next.setHours(h, m, s, 0);
      return next;
    });
  };

  const handleSeasonalPreset = (dateStr: string, timeStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [h, min] = timeStr.split(':').map(Number);
    setActiveDate(() => {
      const next = new Date();
      next.setFullYear(y, m - 1, d);
      next.setHours(h, min, 0, 0);
      return next;
    });
    setIsPlaying(false); // Pause on preset click to allow static analysis
  };

  const resetToCurrentTime = () => {
    setActiveDate(new Date());
  };

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-3xl border border-slate-800/80 shadow-2xl overflow-hidden select-none animate-fade-in">
      <style dangerouslySetInnerHTML={{ __html: `
        .leaflet-container {
          background-color: #030712 !important;
        }
        .leaflet-bar {
          border: 1px solid rgba(255, 255, 255, 0.08) !important;
          box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.3) !important;
          border-radius: 8px !important;
          overflow: hidden;
        }
        .leaflet-bar a {
          background-color: #0f172a !important;
          color: #94a3b8 !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
          transition: all 0.2s ease;
        }
        .leaflet-bar a:hover {
          background-color: #1e293b !important;
          color: #ffffff !important;
        }
        .leaflet-popup-content-wrapper {
          background: #0f172a !important;
          color: #f1f5f9 !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 12px !important;
          box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.5) !important;
        }
        .leaflet-popup-tip {
          background: #0f172a !important;
          border-left: 1px solid rgba(255, 255, 255, 0.08) !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        }
      `}} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      {/* Guide / Info Modal overlay */}
      {showHelp && (
        <div className="absolute inset-0 bg-slate-950/95 z-30 flex items-center justify-center p-6 backdrop-blur-md transition-all duration-300">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl max-w-xl w-full space-y-4 relative shadow-2xl animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowHelp(false)}
              className="absolute top-4 right-4 text-xs font-mono font-bold bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors"
            >
              CLOSE
            </button>
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <HelpCircle className="w-5 h-5 text-indigo-400" />
              <h4 className="font-bold text-lg text-slate-100">Planetary Simulator Guide</h4>
            </div>
            <div className="space-y-4 text-xs sm:text-sm text-slate-350 leading-relaxed font-sans max-h-87.5 overflow-y-auto pr-2">
              <p>
                Welcome to the <strong>Earth Day & Night Simulator</strong>! This dashboard visualizes real-time and simulated solar positioning on a 2D map projection and 3D globe.
              </p>
              <div className="space-y-2">
                <h5 className="font-bold text-indigo-300 text-xs uppercase tracking-wide">Key Visualizations:</h5>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-400">
                  <li><strong>☀️ Golden Sun Marker:</strong> The subsolar point where the sun is directly overhead at Zenith.</li>
                  <li><strong>🌙 Silver Moon Marker:</strong> The antipodal point experiencing astronomical midnight.</li>
                  <li><strong>📍 Location Pin:</strong> Your selected observer city or custom coordinate.</li>
                  <li><strong>🟨 Glowing Amber Ring:</strong> The twilight zone / terminator line where sunrise or sunset is occurring.</li>
                  <li><strong>⛓️ Dashed Beam:</strong> The geodesic great circle path from the observer to the sun.</li>
                </ul>
              </div>
              <div className="space-y-2">
                <h5 className="font-bold text-indigo-300 text-xs uppercase tracking-wide">How to Use:</h5>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-400">
                  <li><strong>Toggle Mode (2D / 3D):</strong> Swap between flat Map projection and interactive WebGL Globe!</li>
                  <li><strong>Switch Themes (2D only):</strong> Toggle themes like 🛰️ Satellite or 🌑 Sleek Dark in the top-right.</li>
                  <li><strong>Diurnal Control:</strong> Drag the diurnal cycle slider to see how the terminator sweeps during the day.</li>
                  <li><strong>Seasonal Shift:</strong> Click the seasonal presets to watch how the tilt of the Earth shifts solar exposure.</li>
                  <li><strong>Set Coordinates:</strong> Select a city, input custom coordinates, or click anywhere directly on the map/globe!</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 p-5 sm:p-8 space-y-6">
        
        {/* Header Block */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-900 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                <Globe className="w-5 h-5 animate-pulse" />
              </span>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight bg-linear-to-r from-slate-100 via-indigo-200 to-indigo-400 bg-clip-text text-transparent">
                Earth Day & Night Simulator
              </h2>
              <button 
                onClick={() => setShowHelp(true)}
                title="Open Simulator Guide"
                aria-label="Open Simulator Guide"
                className="p-1 text-slate-450 hover:text-indigo-400 hover:bg-slate-900 rounded-lg cursor-pointer transition-colors"
              >
                <HelpCircle className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Visualize twilight zones, track subsolar coordinates, and observe seasonal changes across the globe.
            </p>
          </div>
          
          <div className="flex items-center gap-4 flex-wrap">
            {/* 2D vs 3D View Toggler */}
            <div className="flex items-center bg-slate-950 p-1 rounded-2xl border border-slate-900 shadow-inner">
              <button
                onClick={() => setViewMode('2d')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                  viewMode === '2d'
                    ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/20'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                2D Map
              </button>
              <button
                onClick={() => setViewMode('3d')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/20'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                3D Globe
              </button>
            </div>

            {/* Map Theme Toggle (only visible when in 2D mode) */}
            {viewMode === '2d' && (
              <div className="flex items-center gap-2">
                {MAP_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    onClick={() => setSelectedTheme(theme.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      selectedTheme === theme.id
                        ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300 shadow-md shadow-indigo-950/20'
                        : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-350'
                    }`}
                  >
                    <span>{theme.icon}</span>
                    <span className="hidden sm:inline">{theme.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Grid Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Controls Column (left) */}
          <div className="lg:col-span-4 space-y-5">
            
            {/* Simulation Controller */}
            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 backdrop-blur-sm space-y-4 shadow-lg">
              <h3 className="text-xs font-mono font-bold tracking-wider text-slate-500 uppercase flex items-center gap-1.5 pb-2 border-b border-slate-850">
                <Compass className="w-4 h-4 text-indigo-400" />
                SIMULATION TIME
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-1 uppercase">Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      value={simDateStr}
                      onChange={(e) => handleDateChange(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-750 focus:border-indigo-500/50 text-slate-200 rounded-xl px-3 py-2 text-sm outline-none transition-all font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-1 uppercase">Time</label>
                  <div className="relative">
                    <input
                      type="time"
                      value={simTimeStr}
                      onChange={(e) => handleTimeChange(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-750 focus:border-indigo-500/50 text-slate-200 rounded-xl px-3 py-2 text-sm outline-none transition-all font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Dial Slider for day hours */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono text-slate-500">
                  <span>DIURNAL CYCLE</span>
                  <span className="text-indigo-400 font-bold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {simTimeStr}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="23.99"
                  step="0.01"
                  value={sliderHourVal}
                  onChange={handleSliderChange}
                  className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-950 rounded-lg outline-none"
                />
              </div>

              {/* Simulation Speed & Controls */}
              <div className="space-y-3 pt-2">
                <label className="block text-[10px] font-mono text-slate-500 uppercase">Simulation Speed</label>
                <div className="grid grid-cols-4 gap-1">
                  {SPEED_MULTIPLIERS.map((s) => (
                    <button
                      key={s.label}
                      title={s.desc}
                      onClick={() => setSpeedVal(s.value)}
                      className={`py-1 rounded-lg text-[10px] font-semibold transition-all cursor-pointer ${
                        speedVal === s.value
                          ? 'bg-indigo-500/10 border border-indigo-500/30 text-indigo-300'
                          : 'bg-slate-950 border border-slate-850 hover:border-slate-800 text-slate-400'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Controls bar */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-2 border rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                    isPlaying 
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-300 hover:bg-amber-500/15'
                      : 'bg-indigo-500/15 border-indigo-500/25 text-indigo-300 hover:bg-indigo-500/20'
                  }`}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'PAUSE' : 'PLAY'}
                </button>
                <button
                  onClick={resetToCurrentTime}
                  title="Sync with Real-time Clock"
                  aria-label="Sync with Real-time Clock"
                  className="px-3.5 py-2 bg-slate-950 border border-slate-850 hover:border-slate-750 rounded-xl text-xs font-mono text-slate-400 hover:text-slate-200 transition-all flex items-center justify-center cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

            </div>

            {/* Target Location Selector */}
            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 backdrop-blur-sm space-y-4 shadow-lg">
              <h3 className="text-xs font-mono font-bold tracking-wider text-slate-500 uppercase flex items-center gap-1.5 pb-2 border-b border-slate-850">
                <MapPin className="w-4 h-4 text-indigo-400" />
                TARGET LOCATION
              </h3>

              <div className="space-y-3">
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-750 focus:border-indigo-500/50 text-slate-200 rounded-xl px-3 py-2 text-sm outline-none transition-all cursor-pointer font-medium"
                >
                  {CITY_PRESETS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  <option value="Custom Location">Custom Location (Click Map/Coordinates)...</option>
                </select>

                {selectedCity === 'Custom Location' && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="block text-[9px] font-mono text-slate-500 mb-0.5 uppercase">Latitude</label>
                      <input
                        type="number"
                        step="0.0001"
                        min="-90"
                        max="90"
                        value={customLat}
                        onChange={(e) => setCustomLat(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-750 focus:border-indigo-500/50 text-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none transition-all font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-mono text-slate-500 mb-0.5 uppercase">Longitude</label>
                      <input
                        type="number"
                        step="0.0001"
                        min="-180"
                        max="180"
                        value={customLon}
                        onChange={(e) => setCustomLon(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-750 focus:border-indigo-500/50 text-slate-200 rounded-xl px-2.5 py-1.5 text-xs outline-none transition-all font-mono"
                      />
                    </div>
                  </div>
                )}

                {typeof window !== 'undefined' && navigator.geolocation && (
                  <button
                    onClick={useBrowserLocation}
                    type="button"
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-850 bg-slate-950/80 hover:bg-slate-900/60 text-slate-350 text-xs font-semibold rounded-xl transition-all cursor-pointer hover:border-indigo-500/30"
                  >
                    <Compass className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Use My Geolocation</span>
                  </button>
                )}

                <div className="flex gap-2 p-2 bg-indigo-950/10 border border-indigo-950/20 rounded-xl text-[10px] text-indigo-300 items-start">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Tip: You can click anywhere directly on the map/globe to set a custom location!</span>
                </div>
              </div>
            </div>

            {/* Astronomical Season Presets */}
            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 backdrop-blur-sm space-y-3.5 shadow-lg">
              <h3 className="text-xs font-mono font-bold tracking-wider text-slate-500 uppercase flex items-center gap-1.5 pb-2 border-b border-slate-850">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                SEASON PRESETS
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {SEASONAL_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => handleSeasonalPreset(preset.date, preset.time)}
                    className="flex flex-col items-start p-2.5 bg-slate-950/50 border border-slate-850/80 hover:border-indigo-500/20 hover:bg-indigo-950/5 rounded-xl transition-all text-left group cursor-pointer animate-fade-in"
                  >
                    <span className="text-base mb-1">{preset.icon}</span>
                    <span className="text-[10.5px] font-bold text-slate-200 group-hover:text-indigo-300 transition-colors">
                      {preset.name}
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono mt-0.5">{preset.date}</span>
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Map and Stats Section (center/right) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Interactive World Viewport */}
            <div className="relative bg-slate-950 border border-slate-900/80 rounded-3xl overflow-hidden h-105 sm:h-120 shadow-2xl flex flex-col justify-center items-center">
              {!leafletLoaded && viewMode === '2d' && (
                <div className="absolute inset-0 bg-slate-950/90 z-20 flex flex-col items-center justify-center space-y-4">
                  <div className="w-10 h-10 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                  <p className="text-xs font-mono text-slate-400 animate-pulse">Loading Planetary Map Engine...</p>
                </div>
              )}
              {viewMode === '2d' ? (
                <div
                  ref={mapContainerRef}
                  className="w-full h-full min-h-87.5 z-10"
                />
              ) : (
                <ThreeGlobe
                  activeDate={activeDate}
                  activeCoordinates={activeCoordinates}
                  terminatorData={terminatorData}
                  selectedCity={selectedCity}
                  onSelectCoords={(lat, lon) => {
                    setSelectedCity('Custom Location');
                    setCustomLat(lat.toFixed(4));
                    setCustomLon(lon.toFixed(4));
                  }}
                  onFallbackTo2D={() => setViewMode('2d')}
                />
              )}
            </div>

            {/* Stats Dashboard Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* Sunrise / Sunset Event Countdown */}
              <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-4.5 flex flex-col justify-between space-y-3 shadow-md">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Timer className="w-3.5 h-3.5 text-indigo-400" />
                  Upcoming Event
                </span>

                {nextEvent ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      {nextEvent.type === 'Sunset' ? (
                        <Sunset className="w-5 h-5 text-rose-400" />
                      ) : (
                        <Sunrise className="w-5 h-5 text-amber-400" />
                      )}
                      <span className="text-sm font-semibold text-slate-350">
                        {nextEvent.type} at {nextEvent.timeStr}
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tracking-tight text-white">
                      In {nextEvent.countdown}
                    </div>
                  </div>
                ) : (
                  <div className="py-2.5">
                    {solarMetrics.isPolarDay ? (
                      <div className="text-xs font-mono text-amber-400 flex items-center gap-1">
                        <Sparkles className="w-4 h-4 shrink-0 animate-spin-slow" />
                        <span>24h Midnight Sun (No sunset)</span>
                      </div>
                    ) : (
                      <div className="text-xs font-mono text-indigo-300 flex items-center gap-1">
                        <Info className="w-4 h-4 shrink-0 animate-pulse" />
                        <span>24h Polar Night (No sunrise)</span>
                      </div>
                    )}
                  </div>
                )}
                
                <span className="text-[9px] font-mono text-slate-550 italic">
                  Calculated for {selectedCity === 'Custom Location' ? 'Custom Lat/Lon' : selectedCity.split(',')[0]}
                </span>
              </div>

              {/* Local Solar Radiation Metrics */}
              <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-4.5 flex flex-col justify-between space-y-3 shadow-md">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-indigo-400" />
                  Observer Sun Angle
                </span>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Elevation:</span>
                    <span className={`font-mono font-bold ${solarElevation > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                      {solarElevation.toFixed(2)}°
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Zenith Angle:</span>
                    <span className="font-mono text-slate-200 font-bold">{zenithAngle.toFixed(2)}°</span>
                  </div>
                  <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-350 ${solarElevation > 0 ? 'bg-amber-400 shadow-sm shadow-amber-400' : 'bg-slate-800'}`} 
                      style={{ width: `${Math.max(0, Math.min(100, (solarElevation + 90) / 180 * 100))}%` }} 
                    />
                  </div>
                </div>

                <span className="text-[9px] font-mono text-slate-500">
                  {solarElevation > 0 ? 'Sun is above the horizon' : 'Sun is below the horizon'}
                </span>
              </div>

              {/* Solar distance info */}
              <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-4.5 flex flex-col justify-between space-y-3 shadow-md">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-indigo-400" />
                  Distance to Zenith
                </span>

                <div className="space-y-0.5">
                  <div className="text-lg font-bold font-mono tracking-tight text-slate-200">
                    {Math.round(subsolarDistance.km).toLocaleString()} km
                  </div>
                  <div className="text-xs font-mono text-slate-450">
                    {Math.round(subsolarDistance.miles).toLocaleString()} miles
                  </div>
                </div>

                <span className="text-[9px] font-mono text-slate-500 leading-tight block">
                  Geodesic distance to subsolar point (overhead sun)
                </span>
              </div>

            </div>

            {/* Detailed Local Solar Ephemeris */}
            <div className="bg-slate-900/30 border border-slate-900 rounded-3xl p-5 shadow-lg space-y-4">
              <h3 className="text-xs font-mono font-bold tracking-wider text-slate-500 uppercase flex items-center gap-1.5 pb-2 border-b border-slate-850">
                <Sun className="w-4 h-4 text-indigo-400" />
                SOLAR EPHEMERIS DETAIL ({activeDate.getFullYear()})
              </h3>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                
                <div className="bg-slate-950/40 p-3 rounded-2xl border border-slate-900 flex flex-col justify-between min-h-17.5">
                  <span className="text-[9px] font-mono text-slate-550 uppercase">Sunrise</span>
                  <span className="text-sm font-bold font-mono text-slate-100 flex items-center gap-1">
                    <Sunrise className="w-3.5 h-3.5 text-amber-500" />
                    {solarMetrics.sunrise}
                  </span>
                </div>

                <div className="bg-slate-950/40 p-3 rounded-2xl border border-slate-900 flex flex-col justify-between min-h-17.5">
                  <span className="text-[9px] font-mono text-slate-550 uppercase">Sunset</span>
                  <span className="text-sm font-bold font-mono text-slate-100 flex items-center gap-1">
                    <Sunset className="w-3.5 h-3.5 text-rose-500" />
                    {solarMetrics.sunset}
                  </span>
                </div>

                <div className="bg-slate-950/40 p-3 rounded-2xl border border-slate-900 flex flex-col justify-between min-h-17.5">
                  <span className="text-[9px] font-mono text-slate-550 uppercase">Day Length</span>
                  <span className="text-sm font-bold font-mono text-slate-100 flex items-center gap-1">
                    <Timer className="w-3.5 h-3.5 text-sky-400" />
                    {solarMetrics.dayLength}
                  </span>
                </div>

                <div className="bg-slate-950/40 p-3 rounded-2xl border border-slate-900 flex flex-col justify-between min-h-17.5">
                  <span className="text-[9px] font-mono text-slate-550 uppercase">Declination (tilt)</span>
                  <span className="text-sm font-bold font-mono text-slate-100 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-indigo-400" />
                    {terminatorData.sunPos.lat.toFixed(2)}°
                  </span>
                </div>

              </div>

              {/* Subsolar and twilight details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-slate-950/45 p-3 rounded-2xl border border-slate-900 space-y-1.5">
                  <span className="text-[9.5px] font-mono text-amber-400 font-bold block uppercase tracking-wider">Subsolar Coordinates</span>
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-550">Latitude:</span>
                    <span className="text-slate-200">{terminatorData.sunPos.lat.toFixed(4)}°</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-550">Longitude:</span>
                    <span className="text-slate-200">{terminatorData.sunPos.lon.toFixed(4)}°</span>
                  </div>
                </div>

                <div className="bg-slate-950/45 p-3 rounded-2xl border border-slate-900 space-y-1.5">
                  <span className="text-[9.5px] font-mono text-indigo-300 font-bold block uppercase tracking-wider">Twilight Periods</span>
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-500">Golden Hour:</span>
                    <span className="text-amber-300">{solarMetrics.goldenHour}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-500">Blue Hour:</span>
                    <span className="text-sky-300">{solarMetrics.blueHour}</span>
                  </div>
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
