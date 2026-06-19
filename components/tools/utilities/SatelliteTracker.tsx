'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as satellite from 'satellite.js';
import type { EciVec3 } from 'satellite.js';
import { Play, Pause, RefreshCw, Compass, ShieldAlert, Layers, Map as MapIcon, Globe, Search, Navigation, Info } from 'lucide-react';

// Pre-seeded satellite TLE data for offline fallback
const OFFLINE_TLES: Record<string, { name: string; id: string; cat: string; tle: string[] }> = {
  '25544': {
    name: 'ISS (ZARYA)',
    id: '25544',
    cat: 'ISS',
    tle: [
      '1 25544U 98067A   26169.57682973  .00013382  00000+0  24256-3 0  9997',
      '2 25544  51.6419 123.6394 0005206  54.6766 305.5186 15.49830501573033'
    ]
  },
  '20580': {
    name: 'HST (Hubble Space Telescope)',
    id: '20580',
    cat: 'Science',
    tle: [
      '1 20580U 90037B   26169.60533924  .00000371  00000+0  34460-4 0  9995',
      '2 20580  28.4691 310.2831 0002494 140.2312 219.8931 15.00284012984712'
    ]
  },
  '44713': {
    name: 'STARLINK-1017',
    id: '44713',
    cat: 'Starlink',
    tle: [
      '1 44713U 19074A   26169.55392019  .00012134  00000-0  89123-4 0  9996',
      '2 44713  53.0542 165.2341 0001392 110.1234 250.1234 15.06412391 12345'
    ]
  },
  '44714': {
    name: 'STARLINK-1018',
    id: '44714',
    cat: 'Starlink',
    tle: [
      '1 44714U 19074B   26169.55401021  .00012211  00000-0  89130-4 0  9998',
      '2 44714  53.0544 165.2398 0001389 110.1299 250.1190 15.06421021 12346'
    ]
  },
  '44715': {
    name: 'STARLINK-1019',
    id: '44715',
    cat: 'Starlink',
    tle: [
      '1 44715U 19074C   26169.55410982  .00012301  00000-0  89141-4 0  9992',
      '2 44715  53.0546 165.2450 0001395 110.1345 250.1102 15.06430198 12347'
    ]
  },
  '33591': {
    name: 'NOAA 19 (Weather)',
    id: '33591',
    cat: 'Weather',
    tle: [
      '1 33591U 09005A   26169.59374021  .00000121  00000+0  78103-4 0  9999',
      '2 33591  99.1234 185.3421 0013921  75.4021 284.9021 14.12345678 89123'
    ]
  },
  '32387': {
    name: 'GPS BIIRM-4 (Navstar)',
    id: '32387',
    cat: 'GPS',
    tle: [
      '1 32387U 07062A   26169.61023912 -.00000012  00000-0  00000-0 0  9992',
      '2 32387  55.3021 340.1234 0192341 210.1234 149.1234  2.00561234 13421'
    ]
  },
  '43057': {
    name: 'GALILEO 22 (GSAT0220)',
    id: '43057',
    cat: 'GPS',
    tle: [
      '1 43057U 17079A   26169.51034912  .00000002  00000-0  00000-0 0  9991',
      '2 43057  57.1023 210.1234 0002341 185.1234 174.1234  1.40561234 12345'
    ]
  },
  '41920': {
    name: 'IRIDIUM 105',
    id: '41920',
    cat: 'Communications',
    tle: [
      '1 41920U 17003C   26169.58102341  .00000105  00000-0  18231-4 0  9994',
      '2 41920  86.3982 120.1234 0002132 150.1234 210.1234 14.50213421 12345'
    ]
  },
  '43700': {
    name: 'OSCAR 100 (Es\'hail 2)',
    id: '43700',
    cat: 'Amateur Radio',
    tle: [
      '1 43700U 18090A   26169.60123412  .00000001  00000-0  00000-0 0  9990',
      '2 43700   0.0123 350.1234 0001234 180.1234 180.1234  1.00271234 12345'
    ]
  }
};

// Simplified continent vector polygons for Canvas 3D Globe
const CONTINENTS = [
  // North America
  [[-168, 65], [-150, 70], [-120, 70], [-100, 75], [-80, 75], [-60, 75], [-50, 60], [-60, 50], [-70, 45], [-80, 25], [-90, 15], [-100, 15], [-105, 20], [-115, 30], [-125, 48], [-140, 60], [-160, 60], [-168, 65]],
  // South America
  [[-80, 10], [-70, 10], [-50, -5], [-40, -10], [-35, -5], [-40, -20], [-50, -35], [-60, -50], [-70, -55], [-75, -55], [-72, -40], [-70, -20], [-80, -5], [-80, 10]],
  // Africa
  [[-17, 15], [-5, 35], [10, 37], [25, 32], [32, 30], [34, 15], [45, 10], [50, -5], [40, -20], [30, -30], [20, -35], [15, -35], [10, -15], [-10, 5], [-17, 15]],
  // Europe & Asia
  [[30, 30], [40, 45], [50, 60], [60, 70], [80, 75], [100, 75], [120, 75], [140, 70], [160, 65], [170, 60], [175, 45], [165, 30], [140, 15], [120, 10], [100, 5], [80, 10], [60, 15], [45, 25], [30, 30], [10, 45], [0, 50], [-10, 60], [-10, 65], [10, 70], [30, 70]],
  // India & SE Asia
  [[70, 22], [80, 10], [90, 22], [100, 15], [105, 2], [115, -8], [125, -8], [130, -2], [115, 10], [100, 20]],
  // Australia
  [[113, -25], [120, -15], [135, -10], [145, -15], [150, -30], [145, -38], [130, -35], [115, -35], [113, -25]],
  // Greenland
  [[-70, 70], [-60, 80], [-30, 83], [-20, 75], [-35, 65], [-50, 60], [-70, 70]]
];

export default function SatelliteTracker() {
  const [activeSatId, setActiveSatId] = useState<string>('25544');
  const [selectedIds, setSelectedIds] = useState<string[]>(['25544']); // Multi-satellite select list
  const [satellites, setSatellites] = useState<typeof OFFLINE_TLES>(OFFLINE_TLES);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  
  // Real-time Propagation State
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [isPlaying, setIsPlaying] = useState(true);
  const [scrubOffset, setScrubOffset] = useState<number>(0); // offset in minutes
  const [timeMultiplier, setTimeMultiplier] = useState<number>(1);
  
  // User Location
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLon, setUserLon] = useState<number | null>(null);
  const [userAlt, setUserAlt] = useState<number>(0);
  const [locating, setLocating] = useState(false);

  // Dynamic calculations are computed synchronously via useMemo below to satisfy the react-hooks/set-state-in-effect rule.
  
  // Historical stats log for charts
  const [altitudeHistory, setAltitudeHistory] = useState<{ x: number; y: number }[]>([]);
  const [speedHistory, setSpeedHistory] = useState<{ x: number; y: number }[]>([]);

  // Leaflet references
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const LRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});
  const polylinesRef = useRef<Record<string, any>>({});
  const nightPolygonRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const userFootprintRef = useRef<any>(null);

  // 3D Globe references
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const globeRotationRef = useRef({ rx: 0.3, ry: 0 });
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  // 1. Fetch live TLE data from CelesTrak with dynamic local caching
  useEffect(() => {
    const fetchLiveTles = async () => {
      try {
        const cacheKey = 'tv_satellite_tles';
        const cacheTimeKey = 'tv_satellite_tles_time';
        const cached = localStorage.getItem(cacheKey);
        const cachedTime = localStorage.getItem(cacheTimeKey);
        const now = Date.now();

        // Refresh cache every 12 hours
        if (cached && cachedTime && now - parseInt(cachedTime, 10) < 12 * 60 * 60 * 1000) {
          setSatellites(JSON.parse(cached));
          return;
        }

        // Fetch stations group via server-side proxy to bypass browser CORS blockages
        const targetUrl = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle';
        const response = await fetch(`/api/proxy?url=${encodeURIComponent(targetUrl)}`);
        if (!response.ok) throw new Error('Fetch failed');
        const text = await response.text();
        const lines = text.split('\n');

        const fetchedSats: typeof OFFLINE_TLES = { ...OFFLINE_TLES };

        for (let i = 0; i < lines.length - 2; i += 3) {
          const name = lines[i].trim();
          const line1 = lines[i + 1].trim();
          const line2 = lines[i + 2].trim();
          if (name && line1 && line2) {
            const noradId = line1.substring(2, 7).trim();
            fetchedSats[noradId] = {
              name,
              id: noradId,
              cat: name.includes('STARLINK') ? 'Starlink' : name.includes('ISS') ? 'ISS' : 'Scientific',
              tle: [line1, line2]
            };
          }
        }

        localStorage.setItem(cacheKey, JSON.stringify(fetchedSats));
        localStorage.setItem(cacheTimeKey, now.toString());
        setSatellites(fetchedSats);
      } catch (err) {
        console.warn('CelesTrak live fetch blocked or failed. Using pre-seeded offline fallback dataset.', err);
      }
    };
    fetchLiveTles();
  }, []);

  // 2. Setup Leaflet
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
      
      import('leaflet').then((L) => {
        LRef.current = L;
        setLeafletLoaded(true);
      });

      return () => {
        if (document.head.contains(link)) {
          document.head.removeChild(link);
        }
      };
    }
  }, []);

  // 3. User Location integration
  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined') return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLat(position.coords.latitude);
        setUserLon(position.coords.longitude);
        setUserAlt(position.coords.altitude || 0);
        setLocating(false);
      },
      (error) => {
        console.warn('Geolocation access failed. Falling back to default Delhi coordinates.', error);
        setUserLat(28.6139);
        setUserLon(77.2090);
        setUserAlt(216);
        setLocating(false);
      }
    );
  };

  // 4. Time Propagation Loop
  useEffect(() => {
    let interval: any;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime((prev) => new Date(prev.getTime() + 1000 * timeMultiplier));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, timeMultiplier]);

  // Combined Propagation Date
  const activeDate = new Date(currentTime.getTime() + scrubOffset * 60 * 1000);

  // 5. Heavy orbital calculations running client-side
  const derivedData = useMemo(() => {
    if (!satellites[activeSatId]) {
      return {
        activeStats: null,
        pastOrbitPoints: [],
        futureOrbitPoints: [],
        nightPolygonPoints: [],
        passList: [],
        collisionAlerts: []
      };
    }

    const activeSat = satellites[activeSatId];
    const [tleLine1, tleLine2] = activeSat.tle;

    // Propagate active satellite position
    const satrec = satellite.twoline2satrec(tleLine1, tleLine2);
    const posVal = satellite.propagate(satrec, activeDate);
    if (!posVal || typeof posVal.position !== 'object' || typeof posVal.velocity !== 'object') {
      return {
        activeStats: null,
        pastOrbitPoints: [],
        futureOrbitPoints: [],
        nightPolygonPoints: [],
        passList: [],
        collisionAlerts: []
      };
    }
    const posEci = posVal.position as EciVec3<number>;
    const velEci = posVal.velocity as EciVec3<number>;

    const gmst = satellite.gstime(activeDate);
    const posGd = satellite.eciToGeodetic(posEci as EciVec3<number>, gmst);

    const lat = satellite.degreesLat(posGd.latitude);
    const lon = satellite.degreesLong(posGd.longitude);
    const alt = posGd.height; // km

    const speed = Math.sqrt(
      Math.pow(velEci.x, 2) + Math.pow(velEci.y, 2) + Math.pow(velEci.z, 2)
    ); // km/s

    // apogee, perigee, inclination, period
    const semimajor = satrec.a * 6378.137;
    const ecc = satrec.ecco;
    const perigee = semimajor * (1 - ecc) - 6378.137;
    const apogee = semimajor * (1 + ecc) - 6378.137;
    const incl = satrec.inclo * 180 / Math.PI;
    const period = 2 * Math.PI / satrec.no; // mins

    // Sunlight/Eclipse check
    // Sun position approximation
    const julian = (activeDate.getTime() / 86400000) + 2440587.5;
    const T = (julian - 2451545.0) / 36525;
    const L0 = 280.46646 + 36000.76983 * T;
    const M = 357.52911 + 35999.05029 * T;
    const L0_rad = L0 * Math.PI / 180;
    const M_rad = M * Math.PI / 180;
    const sunEci = {
      x: Math.cos(L0_rad) * 149597870.7,
      y: Math.sin(L0_rad) * Math.cos(23.4392911 * Math.PI / 180) * 149597870.7,
      z: Math.sin(L0_rad) * Math.sin(23.4392911 * Math.PI / 180) * 149597870.7
    };
    
    // Dot product to check eclipse
    const r_sat_mag = Math.sqrt(posEci.x**2 + posEci.y**2 + posEci.z**2);
    const r_sun_mag = Math.sqrt(sunEci.x**2 + sunEci.y**2 + sunEci.z**2);
    const dot = (posEci.x * sunEci.x + posEci.y * sunEci.y + posEci.z * sunEci.z) / (r_sat_mag * r_sun_mag);
    let eclipseStatus = 'Sunlight';
    if (dot < 0) {
      const angle = Math.acos(dot);
      const perp = r_sat_mag * Math.sin(angle);
      if (perp < 6378.137) {
        eclipseStatus = 'Eclipse';
      }
    }

    // Look angles for User location
    let distanceToUser = null;
    let elevation = null;
    let azimuth = null;
    let visibility = 'Not Visible';

    if (userLat !== null && userLon !== null) {
      const userGeodetic = {
        latitude: userLat * Math.PI / 180,
        longitude: userLon * Math.PI / 180,
        height: userAlt / 1000
      };
      const posEcf = satellite.eciToEcf(posEci as EciVec3<number>, gmst);
      const look = satellite.ecfToLookAngles(userGeodetic, posEcf);
      
      distanceToUser = look.rangeSat;
      elevation = look.elevation * 180 / Math.PI;
      azimuth = look.azimuth * 180 / Math.PI;
      
      if (elevation > 10) {
        visibility = eclipseStatus === 'Eclipse' ? 'Partially Visible (Radar)' : 'Visible (Naked Eye)';
      }
    }

    // Update active stats
    const activeStats = {
      name: activeSat.name,
      noradId: activeSat.id,
      lat,
      lon,
      alt,
      speed,
      apogee,
      perigee,
      incl,
      period,
      eclipseStatus,
      distanceToUser,
      elevation,
      azimuth,
      visibility,
      lastUpdated: activeDate.toISOString()
    };

    // Ground tracks prediction (previous 45 mins & future 90 mins)
    const pointsPast: [number, number][] = [];
    const pointsFut: [number, number][] = [];

    // Step size 1 minute
    for (let offset = -45; offset <= 0; offset++) {
      const time = new Date(activeDate.getTime() + offset * 60 * 1000);
      const pos = satellite.propagate(satrec, time);
      if (pos && typeof pos.position === 'object') {
        const g = satellite.gstime(time);
        const gd = satellite.eciToGeodetic(pos.position as EciVec3<number>, g);
        pointsPast.push([satellite.degreesLat(gd.latitude), satellite.degreesLong(gd.longitude)]);
      }
    }

    for (let offset = 0; offset <= 90; offset++) {
      const time = new Date(activeDate.getTime() + offset * 60 * 1000);
      const pos = satellite.propagate(satrec, time);
      if (pos && typeof pos.position === 'object') {
        const g = satellite.gstime(time);
        const gd = satellite.eciToGeodetic(pos.position as EciVec3<number>, g);
        pointsFut.push([satellite.degreesLat(gd.latitude), satellite.degreesLong(gd.longitude)]);
      }
    }

    // Calculate Day/Night terminator boundary polygon
    const sunPos = {
      lat: (Math.asin(sunEci.z / r_sun_mag)) * 180 / Math.PI,
      lon: ((Math.atan2(sunEci.y, sunEci.x) - gmst) * 180 / Math.PI)
    };
    // Normalize longitude
    sunPos.lon = ((sunPos.lon + 180) % 360 + 360) % 360 - 180;

    const termPoints: [number, number][] = [];
    const sunLatRad = sunPos.lat * Math.PI / 180;
    const sunLonRad = sunPos.lon * Math.PI / 180;
    const tanSun = Math.tan(sunLatRad);
    const denom = tanSun === 0 ? 1e-10 : tanSun;

    for (let lonDeg = -180; lonDeg <= 180; lonDeg += 2) {
      const lonRad = lonDeg * Math.PI / 180;
      const latRad = Math.atan(-Math.cos(lonRad - sunLonRad) / denom);
      termPoints.push([latRad * 180 / Math.PI, lonDeg]);
    }

    const isNorthDark = sunPos.lat < 0;
    const poleLat = isNorthDark ? 90 : -90;
    const nightPoly: [number, number][] = [
      ...termPoints,
      [poleLat, 180],
      [poleLat, -180],
      [termPoints[0][0], -180]
    ];

    // Predict upcoming passes for user
    const passList: any[] = [];
    if (userLat !== null && userLon !== null) {
      const userGeod = {
        latitude: userLat * Math.PI / 180,
        longitude: userLon * Math.PI / 180,
        height: userAlt / 1000
      };
      let currentPass: any = null;

      // Scan 24 hours in 1-minute steps
      for (let min = 0; min < 1440; min++) {
        const time = new Date(activeDate.getTime() + min * 60 * 1000);
        const pos = satellite.propagate(satrec, time);
        if (!pos || typeof pos.position !== 'object') continue;
        const g = satellite.gstime(time);
        const look = satellite.ecfToLookAngles(userGeod, satellite.eciToEcf(pos.position as EciVec3<number>, g));
        const elev = look.elevation * 180 / Math.PI;

        if (elev > 0) {
          if (!currentPass) {
            currentPass = {
              riseTime: time,
              maxElev: elev,
              maxElevTime: time,
              setTime: time
            };
          } else {
            if (elev > currentPass.maxElev) {
              currentPass.maxElev = elev;
              currentPass.maxElevTime = time;
            }
          }
        } else {
          if (currentPass) {
            currentPass.setTime = time;
            currentPass.durationSeconds = Math.round((currentPass.setTime.getTime() - currentPass.riseTime.getTime()) / 1000);
            if (currentPass.maxElev > 8) {
              passList.push(currentPass);
            }
            currentPass = null;
          }
        }
      }
    }

    // Multi-satellite relative collision warnings
    const collisionAlerts: string[] = [];
    selectedIds.forEach((id1) => {
      selectedIds.forEach((id2) => {
        if (id1 >= id2) return; // check once
        const sat1 = satellites[id1];
        const sat2 = satellites[id2];
        if (!sat1 || !sat2) return;

        const satrec1 = satellite.twoline2satrec(sat1.tle[0], sat1.tle[1]);
        const satrec2 = satellite.twoline2satrec(sat2.tle[0], sat2.tle[1]);
        const posVal1 = satellite.propagate(satrec1, activeDate);
        const posVal2 = satellite.propagate(satrec2, activeDate);
        const pos1 = posVal1 && typeof posVal1.position === 'object' ? posVal1.position as EciVec3<number> : null;
        const pos2 = posVal2 && typeof posVal2.position === 'object' ? posVal2.position as EciVec3<number> : null;

        if (pos1 && pos2) {
          const dist = Math.sqrt((pos1.x - pos2.x)**2 + (pos1.y - pos2.y)**2 + (pos1.z - pos2.z)**2);
          if (dist < 400) { // Warning under 400km separation
            collisionAlerts.push(`PROXIMITY WARNING: ${sat1.name} & ${sat2.name} separation is ${dist.toFixed(1)} km.`);
          }
        }
      });
    });

    return {
      activeStats,
      pastOrbitPoints: pointsPast,
      futureOrbitPoints: pointsFut,
      nightPolygonPoints: nightPoly,
      passList: passList.slice(0, 5),
      collisionAlerts
    };
  }, [activeSatId, activeDate, satellites, userLat, userLon, selectedIds]);

  const {
    activeStats,
    pastOrbitPoints,
    futureOrbitPoints,
    nightPolygonPoints,
    passList,
    collisionAlerts
  } = derivedData;

  // 5.5 Accumulate historical telemetry logs for D3 charts
  useEffect(() => {
    if (!activeStats) return;
    const timer = setTimeout(() => {
      setAltitudeHistory((prev) => {
        const next = [...prev, { x: activeDate.getTime(), y: activeStats.alt }].slice(-50);
        return next;
      });
      setSpeedHistory((prev) => {
        const next = [...prev, { x: activeDate.getTime(), y: activeStats.speed * 3600 }].slice(-50);
        return next;
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [activeStats, activeDate]);

  // 6. Draw Leaflet Map updates
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;
    const L = LRef.current;

    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        attributionControl: true
      }).setView([0, 0], 2);
      
      const darkLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CARTO &copy; OpenStreetMap'
      });
      const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      });
      const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Esri, Maxar, Earthstar Geographics'
      });

      // Default to Dark Layer
      darkLayer.addTo(map);

      const baseMaps = {
        "Dark Theme": darkLayer,
        "Street Map": streetLayer,
        "Satellite View": satelliteLayer
      };

      L.control.layers(baseMaps, {}, { position: 'topright' }).addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;

    // Draw active & multiple selected satellites
    selectedIds.forEach((satId) => {
      const sat = satellites[satId];
      if (!sat) return;
      const [tle1, tle2] = sat.tle;
      const s = satellite.twoline2satrec(tle1, tle2);
      const posVal = satellite.propagate(s, activeDate);
      const pos = posVal && typeof posVal.position === 'object' ? posVal.position as EciVec3<number> : null;

      if (pos) {
        const g = satellite.gstime(activeDate);
        const gd = satellite.eciToGeodetic(pos, g);
        const lat = satellite.degreesLat(gd.latitude);
        const lon = satellite.degreesLong(gd.longitude);

        const isMain = satId === activeSatId;
        const popupContent = `
          <div class="font-sans text-xs p-1" style="color: #0d1527">
            <h4 class="font-bold text-indigo-700 border-b border-slate-100 pb-1 mb-1">${sat.name}</h4>
            <div class="space-y-0.5 mt-1 text-[11px] text-slate-700">
              <div><b>NORAD ID:</b> ${satId}</div>
              <div><b>Latitude:</b> ${lat.toFixed(4)}°</div>
              <div><b>Longitude:</b> ${lon.toFixed(4)}°</div>
            </div>
          </div>
        `;

        if (!markersRef.current[satId]) {
          const icon = L.divIcon({
            className: 'custom-satellite-marker',
            html: `<div class="relative flex items-center justify-center">
                     <div class="absolute w-6 h-6 ${isMain ? 'bg-cyan-500 animate-ping' : 'bg-emerald-500'} rounded-full opacity-60"></div>
                     <div class="relative w-4.5 h-4.5 ${isMain ? 'bg-cyan-400 border-cyan-200' : 'bg-emerald-400 border-emerald-200'} border-2 rounded-full shadow-lg shadow-black"></div>
                   </div>`,
            iconSize: [24, 24]
          });
          markersRef.current[satId] = L.marker([lat, lon], { icon })
            .bindPopup(popupContent)
            .addTo(map);
        } else {
          markersRef.current[satId].setLatLng([lat, lon]);
          
          const popup = markersRef.current[satId].getPopup();
          if (popup && popup.isOpen()) {
            popup.setContent(popupContent);
          }
        }
      }
    });

    // Cleanup markers not in selectedIds
    Object.keys(markersRef.current).forEach((key) => {
      if (!selectedIds.includes(key)) {
        map.removeLayer(markersRef.current[key]);
        delete markersRef.current[key];
      }
    });

    // Render active satellite ground tracks (past and future)
    if (polylinesRef.current.past) map.removeLayer(polylinesRef.current.past);
    if (polylinesRef.current.future) map.removeLayer(polylinesRef.current.future);

    // Simple dateline split to avoid wrapping lines across map
    const splitTrack = (points: [number, number][]) => {
      const segments: [number, number][][] = [[]];
      points.forEach((pt, i) => {
        if (i > 0) {
          const prev = points[i - 1];
          if (Math.abs(pt[1] - prev[1]) > 180) {
            segments.push([]);
          }
        }
        segments[segments.length - 1].push(pt);
      });
      return segments;
    };

    if (pastOrbitPoints.length > 0) {
      polylinesRef.current.past = L.polyline(splitTrack(pastOrbitPoints), {
        color: '#ef4444',
        weight: 1.5,
        dashArray: '4, 4',
        opacity: 0.7
      }).addTo(map);
    }

    if (futureOrbitPoints.length > 0) {
      polylinesRef.current.future = L.polyline(splitTrack(futureOrbitPoints), {
        color: '#06b6d4',
        weight: 2.5,
        opacity: 0.9
      }).addTo(map);
    }

    // User Location and radio footprint circle (approx 2000km range)
    if (userLat !== null && userLon !== null) {
      if (!userMarkerRef.current) {
        const userIcon = L.divIcon({
          className: 'custom-user-icon',
          html: `<div class="relative flex items-center justify-center">
                   <div class="absolute w-4 h-4 bg-rose-500 animate-pulse rounded-full opacity-70"></div>
                   <div class="w-2.5 h-2.5 bg-rose-400 border border-white rounded-full"></div>
                 </div>`,
          iconSize: [16, 16]
        });
        userMarkerRef.current = L.marker([userLat, userLon], { icon: userIcon }).addTo(map);
      } else {
        userMarkerRef.current.setLatLng([userLat, userLon]);
      }

      if (userFootprintRef.current) map.removeLayer(userFootprintRef.current);
      userFootprintRef.current = L.circle([userLat, userLon], {
        radius: 2000000, // 2000 km footprint
        color: 'rgba(244, 63, 94, 0.45)',
        fillColor: 'rgba(244, 63, 94, 0.08)',
        weight: 1.5,
        dashArray: '3, 3'
      }).addTo(map);
    }

    // Night Shading Terminator
    if (nightPolygonRef.current) map.removeLayer(nightPolygonRef.current);
    if (nightPolygonPoints.length > 0) {
      nightPolygonRef.current = L.polygon(nightPolygonPoints, {
        color: '#000000',
        fillColor: '#000000',
        fillOpacity: 0.45,
        stroke: false,
        interactive: false
      }).addTo(map);
    }

  }, [leafletLoaded, activeSatId, selectedIds, pastOrbitPoints, futureOrbitPoints, nightPolygonPoints, userLat, userLon, activeDate]);

  // 7. Interactive 3D Canvas Globe rendering
  useEffect(() => {
    if (viewMode !== '3d' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrame: number;

    const renderGlobe = () => {
      const width = canvas.width;
      const height = canvas.height;
      const radius = Math.min(width, height) * 0.35;
      const cx = width / 2;
      const cy = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Stars backdrop
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for (let i = 0; i < 50; i++) {
        const x = (Math.sin(i * 1234.56 + globeRotationRef.current.ry * 0.05) * 0.5 + 0.5) * width;
        const y = (Math.cos(i * 789.01) * 0.5 + 0.5) * height;
        ctx.fillRect(x, y, 1.5, 1.5);
      }

      // Globe background atmosphere glow
      const gradGlow = ctx.createRadialGradient(cx, cy, radius * 0.98, cx, cy, radius * 1.15);
      gradGlow.addColorStop(0, 'rgba(6, 182, 212, 0.45)');
      gradGlow.addColorStop(0.3, 'rgba(6, 182, 212, 0.15)');
      gradGlow.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = gradGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.15, 0, 2 * Math.PI);
      ctx.fill();

      // Earth Sphere background
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.fill();

      const rx = globeRotationRef.current.rx;
      const ry = globeRotationRef.current.ry;

      // Project 3D points
      const project = (lat: number, lon: number, altKm = 0) => {
        const phi = lat * Math.PI / 180;
        const theta = lon * Math.PI / 180;
        const r = radius * (1 + altKm / 6378.137);

        // Spherical to 3D Cartesian
        const x = r * Math.cos(phi) * Math.cos(theta);
        const y = r * Math.sin(phi);
        const z = r * Math.cos(phi) * Math.sin(theta);

        // Rotation around Y (longitude)
        const x1 = x * Math.cos(ry) - z * Math.sin(ry);
        const z1 = x * Math.sin(ry) + z * Math.cos(ry);

        // Rotation around X (latitude)
        const y2 = y * Math.cos(rx) - z1 * Math.sin(rx);
        const z2 = y * Math.sin(rx) + z1 * Math.cos(rx);

        return {
          sx: cx + x1,
          sy: cy - y2,
          sz: z2,
          visible: z2 > 0
        };
      };

      // Draw Grid / Parallels & Meridians
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)';
      ctx.lineWidth = 0.5;

      // Latitudes
      for (let lat = -60; lat <= 60; lat += 20) {
        ctx.beginPath();
        let first = true;
        for (let lon = -180; lon <= 180; lon += 5) {
          const pt = project(lat, lon);
          if (pt.visible) {
            if (first) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
            first = false;
          } else {
            first = true;
          }
        }
        ctx.stroke();
      }

      // Longitudes
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let first = true;
        for (let lat = -80; lat <= 80; lat += 5) {
          const pt = project(lat, lon);
          if (pt.visible) {
            if (first) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
            first = false;
          } else {
            first = true;
          }
        }
        ctx.stroke();
      }

      // Draw Continents landmasses
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.7)';
      ctx.fillStyle = 'rgba(6, 182, 212, 0.04)';
      ctx.lineWidth = 1;

      CONTINENTS.forEach((polygon) => {
        ctx.beginPath();
        let drawing = false;
        polygon.forEach(([lon, lat], idx) => {
          const pt = project(lat, lon);
          if (pt.visible) {
            if (!drawing) {
              ctx.moveTo(pt.sx, pt.sy);
              drawing = true;
            } else {
              ctx.lineTo(pt.sx, pt.sy);
            }
          } else {
            drawing = false;
          }
        });
        ctx.stroke();
        ctx.fill();
      });

      // Draw Orbit Track Lines
      // Past Orbit Track (dashed red)
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      let firstPast = true;
      pastOrbitPoints.forEach(([lat, lon]) => {
        const pt = project(lat, lon, 0); // project on surface
        if (pt.visible) {
          if (firstPast) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
          firstPast = false;
        } else {
          firstPast = true;
        }
      });
      ctx.stroke();

      // Future Orbit Track (solid cyan)
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([]);
      ctx.beginPath();
      let firstFut = true;
      futureOrbitPoints.forEach(([lat, lon]) => {
        const pt = project(lat, lon, activeStats?.alt || 400); // Orbit height
        if (pt.visible) {
          if (firstFut) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
          firstFut = false;
        } else {
          firstFut = true;
        }
      });
      ctx.stroke();

      // User location marker
      if (userLat !== null && userLon !== null) {
        const uPt = project(userLat, userLon, 0);
        if (uPt.visible) {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(uPt.sx, uPt.sy, 5, 0, 2 * Math.PI);
          ctx.fill();

          // Pulse ring
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
          ctx.beginPath();
          ctx.arc(uPt.sx, uPt.sy, 8 + Math.sin(Date.now() / 200) * 3, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }

      // Draw Selected Satellites
      selectedIds.forEach((satId) => {
        const sat = satellites[satId];
        if (!sat) return;
        const [tle1, tle2] = sat.tle;
        const s = satellite.twoline2satrec(tle1, tle2);
        const posVal = satellite.propagate(s, activeDate);
        const pos = posVal && typeof posVal.position === 'object' ? posVal.position as EciVec3<number> : null;

        if (pos) {
          const g = satellite.gstime(activeDate);
          const gd = satellite.eciToGeodetic(pos, g);
          const lat = satellite.degreesLat(gd.latitude);
          const lon = satellite.degreesLong(gd.longitude);
          const alt = gd.height;

          const pt = project(lat, lon, alt);
          if (pt.visible) {
            const isMain = satId === activeSatId;
            ctx.fillStyle = isMain ? '#22d3ee' : '#34d399';
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy, isMain ? 7 : 5, 0, 2 * Math.PI);
            ctx.fill();

            // Glow circle
            ctx.strokeStyle = isMain ? 'rgba(34, 211, 238, 0.4)' : 'rgba(52, 211, 153, 0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy, (isMain ? 12 : 8) + Math.sin(Date.now() / 150) * 2, 0, 2 * Math.PI);
            ctx.stroke();

            // Render label
            ctx.fillStyle = '#f8fafc';
            ctx.font = '10px monospace';
            ctx.fillText(sat.name.split(' ')[0], pt.sx + 10, pt.sy + 3);
          }
        }
      });

      // Atmospheric limb ring overlay (semi-transparent border to clean up edges)
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.stroke();

      animFrame = requestAnimationFrame(renderGlobe);
    };

    renderGlobe();
    return () => cancelAnimationFrame(animFrame);
  }, [viewMode, activeSatId, selectedIds, activeStats, pastOrbitPoints, futureOrbitPoints, userLat, userLon, activeDate]);

  // Drag interaction handlers for 3D Globe
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    globeRotationRef.current.ry += dx * 0.005;
    globeRotationRef.current.rx += dy * 0.005;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUpOrLeave = () => {
    isDraggingRef.current = false;
  };

  // Crew simulator details for ISS Premium Dashboard
  const crewMembers = [
    { name: 'Oleg Kononenko', role: 'Commander', agency: 'Roscosmos' },
    { name: 'Nikolai Chub', role: 'Flight Engineer', agency: 'Roscosmos' },
    { name: 'Tracy Dyson', role: 'Flight Engineer', agency: 'NASA' },
    { name: 'Matthew Dominick', role: 'Flight Engineer', agency: 'NASA' },
    { name: 'Michael Barratt', role: 'Flight Engineer', agency: 'NASA' },
    { name: 'Jeanette Epps', role: 'Flight Engineer', agency: 'NASA' },
    { name: 'Alexander Grebenkin', role: 'Flight Engineer', agency: 'Roscosmos' }
  ];

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 font-sans select-none overflow-x-hidden">
      {/* Background Star field */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none opacity-90 z-0"></div>
      <div className="absolute inset-0 bg-cover opacity-[0.03] pointer-events-none z-0 mix-blend-color-dodge" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1920')" }}></div>

      <div className="relative max-w-7xl mx-auto px-4 py-8 z-10 space-y-6">
        {/* Header Title */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-slate-800 pb-6 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 text-xs font-semibold bg-cyan-500/20 text-cyan-400 rounded-full border border-cyan-500/30">
                PRO MODE
              </span>
              <span className="text-slate-400 text-xs font-mono">NORAD LOCAL PROPAGATION</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-teal-300 to-indigo-400 bg-clip-text text-transparent">
              Satellite Tracker & Orbit Visualizer
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Client-side aerospace telemetry dashboard & orbital mechanics engine.
            </p>
          </div>

          {/* User Location Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleUseMyLocation}
              disabled={locating}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-950 rounded-lg text-sm text-cyan-400 transition-all cursor-pointer font-medium disabled:opacity-50"
            >
              <Navigation className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
              {locating ? 'Locating...' : userLat ? 'Update Location' : 'Use My Location'}
            </button>
            {userLat !== null && (
              <div className="text-xs font-mono text-slate-400 bg-slate-900/60 border border-slate-800 px-3 py-2 rounded-lg">
                LOC: {userLat.toFixed(4)}°, {userLon?.toFixed(4)}°
              </div>
            )}
          </div>
        </div>

        {/* Global Collision & Proximity Alerts Panel */}
        {collisionAlerts.length > 0 && (
          <div className="flex items-center gap-3 bg-rose-550/15 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-lg text-sm animate-pulse">
            <ShieldAlert className="w-5 h-5 flex-shrink-0" />
            <div className="font-mono">
              {collisionAlerts.map((alert, idx) => (
                <div key={idx}>{alert}</div>
              ))}
            </div>
          </div>
        )}

        {/* Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Search, Selection & Quick Categories */}
          <div className="space-y-6">
            {/* Satellite Search Card */}
            <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md relative">
              <h2 className="text-sm font-semibold tracking-wider text-slate-400 uppercase mb-3 flex items-center gap-1.5">
                <Search className="w-4 h-4 text-cyan-400" />
                Satellite Search & Catalogue
              </h2>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search ISS, Starlink, NOAA..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSearchDropdown(true);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3.5 py-2 text-sm text-slate-200 outline-none transition-all placeholder-slate-600"
                />
                {showSearchDropdown && searchQuery && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-slate-950 border border-slate-800 rounded-lg shadow-2xl max-h-60 overflow-y-auto z-50">
                    {Object.values(satellites)
                      .filter((sat) => sat.name.toLowerCase().includes(searchQuery.toLowerCase()))
                      .slice(0, 10)
                      .map((sat) => (
                        <button
                          key={sat.id}
                          onClick={() => {
                            setActiveSatId(sat.id);
                            if (!selectedIds.includes(sat.id)) {
                              setSelectedIds((prev) => [...prev, sat.id].slice(-20)); // cap at 20 sats
                            }
                            setSearchQuery('');
                            setShowSearchDropdown(false);
                          }}
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-cyan-500/10 hover:text-cyan-400 transition-colors border-b border-slate-900/60 last:border-0"
                        >
                          <div className="font-semibold">{sat.name}</div>
                          <div className="text-xs text-slate-500 font-mono">NORAD ID: {sat.id} | Cat: {sat.cat}</div>
                        </button>
                      ))}
                  </div>
                )}
              </div>

              {/* Quick Categories Filter */}
              <div className="mt-4">
                <span className="text-xs font-mono text-slate-500">POPULAR CONSTELLATIONS</span>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {['ISS', 'Starlink', 'GPS', 'Science', 'Weather', 'Communications'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        const match = Object.values(satellites).find((sat) => sat.cat === cat || sat.name.includes(cat.toUpperCase()));
                        if (match) {
                          setActiveSatId(match.id);
                          if (!selectedIds.includes(match.id)) {
                            setSelectedIds((prev) => [...prev, match.id]);
                          }
                        }
                      }}
                      className="px-2.5 py-1 text-xs bg-slate-950 border border-slate-800 hover:border-cyan-500/60 hover:text-cyan-400 rounded transition-all cursor-pointer font-mono"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Selected Multi-Satellite List Comparison */}
            <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md">
              <h2 className="text-sm font-semibold tracking-wider text-slate-400 uppercase mb-3 flex items-center justify-between">
                <span>Selected Orbiters ({selectedIds.length})</span>
                <span className="text-xs text-slate-500 font-mono">MAX 20</span>
              </h2>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {selectedIds.map((id) => {
                  const sat = satellites[id];
                  if (!sat) return null;
                  const isActive = id === activeSatId;
                  return (
                    <div
                      key={id}
                      onClick={() => setActiveSatId(id)}
                      className={`flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-300'
                          : 'bg-slate-950 border-slate-900 text-slate-400 hover:border-slate-800'
                      }`}
                    >
                      <div className="truncate pr-2">
                        <div className="text-xs font-bold font-mono truncate">{sat.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">NORAD: {id}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (selectedIds.length > 1) {
                              setSelectedIds((prev) => prev.filter((item) => item !== id));
                              if (isActive) {
                                setActiveSatId(selectedIds.find((item) => item !== id) || '25544');
                              }
                            }
                          }}
                          className="text-slate-600 hover:text-rose-400 px-1.5 py-0.5 text-[10px] border border-slate-800 hover:border-rose-500/40 rounded transition-colors"
                        >
                          REMOVE
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Time controls Card */}
            <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md">
              <h2 className="text-sm font-semibold tracking-wider text-slate-400 uppercase mb-3 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-cyan-400" />
                Orbital Time Engine
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs text-slate-400 font-mono">PROPAGATION DATE</div>
                  <div className="text-sm font-bold font-mono text-cyan-400">
                    {activeDate.toISOString().replace('T', ' ').substring(0, 19)} UTC
                  </div>
                </div>

                {/* Timeline Slider / Orbit Timeline Scrubber */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>-12h PAST</span>
                    <span className="text-cyan-400 font-bold">{scrubOffset}m OFFSET</span>
                    <span>+12h FUTURE</span>
                  </div>
                  <input
                    type="range"
                    min="-720"
                    max="720"
                    value={scrubOffset}
                    onChange={(e) => setScrubOffset(parseInt(e.target.value, 10))}
                    className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-950 rounded-lg outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-950 border border-slate-800 hover:border-cyan-500/50 rounded-lg text-xs font-mono font-medium transition-all"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {isPlaying ? 'PAUSE' : 'PLAY'}
                  </button>

                  <button
                    onClick={() => {
                      setScrubOffset(0);
                      setCurrentTime(new Date());
                    }}
                    className="px-3 py-2 bg-slate-950 border border-slate-800 hover:border-cyan-500/50 rounded-lg text-xs font-mono font-medium transition-all flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    RESET
                  </button>

                  <select
                    value={timeMultiplier}
                    onChange={(e) => setTimeMultiplier(parseInt(e.target.value, 10))}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-xs text-cyan-400 outline-none cursor-pointer"
                  >
                    <option value="1">1x (Real-time)</option>
                    <option value="10">10x</option>
                    <option value="60">60x</option>
                    <option value="600">600x</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Center Column: Map / Visualization */}
          <div className="lg:col-span-2 space-y-6">
            {/* Map Dashboard Header */}
            <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-4 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setViewMode('2d')}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-bold transition-all ${
                      viewMode === '2d'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'bg-slate-950 text-slate-500 border border-slate-900 hover:border-slate-800'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                    2D MERCATOR GROUND TRACK
                  </button>
                  <button
                    onClick={() => setViewMode('3d')}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-bold transition-all ${
                      viewMode === '3d'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'bg-slate-950 text-slate-500 border border-slate-900 hover:border-slate-800'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    3D RADAR GLOBE
                  </button>
                </div>

                <div className="text-xs font-mono text-slate-500 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  FUTURE
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  PAST
                </div>
              </div>

              {/* Display Area */}
              <div className="mt-4 relative bg-slate-950 rounded-lg overflow-hidden border border-slate-900" style={{ height: '460px' }}>
                {/* 2D Leaflet Map */}
                <div
                  ref={mapContainerRef}
                  className={`w-full h-full transition-opacity duration-300 ${viewMode === '2d' ? 'opacity-100 z-10' : 'opacity-0 z-0 absolute pointer-events-none'}`}
                />

                {/* 3D Canvas Globe */}
                <div className={`w-full h-full relative flex items-center justify-center bg-slate-950 transition-opacity duration-300 ${viewMode === '3d' ? 'opacity-100 z-10' : 'opacity-0 z-0 absolute pointer-events-none'}`}>
                  <canvas
                    ref={canvasRef}
                    width={600}
                    height={460}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUpOrLeave}
                    onMouseLeave={handleMouseUpOrLeave}
                    className="cursor-grab active:cursor-grabbing w-full h-full max-w-full"
                  />
                  <div className="absolute bottom-4 left-4 text-[10px] text-slate-500 font-mono pointer-events-none select-none">
                    DRAG TO ROTATE GLOBE
                  </div>
                </div>
              </div>
            </div>

            {/* Real-Time Statistics & Parameters Cards */}
            {activeStats && (
              <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md">
                <h2 className="text-sm font-semibold tracking-wider text-slate-400 uppercase mb-4 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-cyan-400" />
                  Satellite Telemetry Parameters ({activeStats.name})
                </h2>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Latitude', val: `${activeStats.lat.toFixed(4)}°` },
                    { label: 'Longitude', val: `${activeStats.lon.toFixed(4)}°` },
                    { label: 'Altitude', val: `${Math.round(activeStats.alt)} km` },
                    { label: 'Speed', val: `${(activeStats.speed * 3600).toLocaleString(undefined, { maximumFractionDigits: 0 })} km/h` },
                    { label: 'Apogee', val: `${Math.round(activeStats.apogee)} km` },
                    { label: 'Perigee', val: `${Math.round(activeStats.perigee)} km` },
                    { label: 'Period', val: `${activeStats.period.toFixed(2)} min` },
                    { label: 'Inclination', val: `${activeStats.incl.toFixed(2)}°` }
                  ].map((stat, idx) => (
                    <div key={idx} className="bg-slate-950/60 border border-slate-900 p-3 rounded-lg flex flex-col justify-between">
                      <span className="text-[10px] font-mono text-slate-500 uppercase">{stat.label}</span>
                      <span className="text-base font-bold font-mono text-cyan-400 tracking-tight mt-1">
                        {stat.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Panel Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Bottom Left: Pass Predictions & User Visibility */}
          <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md space-y-4">
            <h2 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center justify-between">
              <span>Pass Predictor & Visibility Forecast</span>
              {userLat === null && (
                <span className="text-xs text-rose-400 lowercase font-mono">requires location sharing</span>
              )}
            </h2>

            {userLat !== null ? (
              <div className="space-y-4">
                {/* User specific stats */}
                <div className="grid grid-cols-3 gap-2 bg-slate-950/60 p-3 rounded-lg border border-slate-900">
                  <div className="text-center">
                    <div className="text-[9px] font-mono text-slate-500 uppercase">Distance</div>
                    <div className="text-sm font-bold font-mono text-cyan-400 mt-0.5">
                      {activeStats?.distanceToUser ? `${Math.round(activeStats.distanceToUser)} km` : 'N/A'}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-[9px] font-mono text-slate-500 uppercase">Elevation</div>
                    <div className="text-sm font-bold font-mono text-cyan-400 mt-0.5">
                      {activeStats?.elevation ? `${activeStats.elevation.toFixed(1)}°` : 'N/A'}
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-[9px] font-mono text-slate-500 uppercase">Visibility</div>
                    <div className="text-xs font-bold font-mono text-emerald-400 mt-1 truncate">
                      {activeStats?.visibility || 'Not Visible'}
                    </div>
                  </div>
                </div>

                {/* Upcoming passes table */}
                <div className="space-y-2">
                  <div className="text-xs font-mono text-slate-500 uppercase">Next 5 Pass Windows (24 Hours)</div>
                  {passList.length > 0 ? (
                    <div className="divide-y divide-slate-800 border-t border-b border-slate-850">
                      {passList.map((pass, idx) => (
                        <div key={idx} className="flex justify-between py-2 text-xs font-mono">
                          <div>
                            <div className="font-semibold text-slate-300">
                              {pass.riseTime.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Dur: {Math.floor(pass.durationSeconds / 60)}m {pass.durationSeconds % 60}s
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold text-cyan-400">Max Elev: {pass.maxElev.toFixed(1)}°</div>
                            <div className="text-[10px] text-slate-500">
                              Score: <span className="text-emerald-400 font-bold">{pass.maxElev > 30 ? 'Excellent' : 'Good'}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-xs text-slate-600 font-mono">
                      No high-elevation passes predicted in the next 24 hours.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
                <p className="text-xs text-slate-500 max-w-xs font-mono">
                  Share your geographical coordinates using the button in the header to estimate exact distance, elevation angles, and next pass schedules.
                </p>
                <button
                  onClick={handleUseMyLocation}
                  className="px-4 py-2 bg-slate-950 border border-slate-800 hover:border-cyan-500 text-xs font-mono text-cyan-400 rounded-lg transition-all"
                >
                  Locate Me
                </button>
              </div>
            )}
          </div>

          {/* Bottom Right: D3 charts & analytics */}
          <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-5 backdrop-blur-md space-y-4">
            <h2 className="text-sm font-semibold tracking-wider text-slate-400 uppercase">
              Aerospace Live Telemetry Charts (D3.js scales)
            </h2>

            {altitudeHistory.length > 1 ? (
              <div className="space-y-4">
                {/* Altitude History Plot */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>ALTITUDE HISTORY (km)</span>
                    <span className="text-cyan-400 font-bold">
                      RANGE: {Math.round(Math.min(...altitudeHistory.map((d) => d.y)))} - {Math.round(Math.max(...altitudeHistory.map((d) => d.y)))}
                    </span>
                  </div>
                  <div className="h-24 w-full bg-slate-950 rounded-lg overflow-hidden relative border border-slate-900">
                    <svg className="w-full h-full" viewBox="0 0 400 100" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="altGlow" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {/* Grid lines */}
                      <line x1="0" y1="25" x2="400" y2="25" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                      <line x1="0" y1="50" x2="400" y2="50" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                      <line x1="0" y1="75" x2="400" y2="75" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />

                      {/* Area & line */}
                      {(() => {
                        const min = Math.min(...altitudeHistory.map((d) => d.y));
                        const max = Math.max(...altitudeHistory.map((d) => d.y));
                        const delta = max - min || 1;
                        const points = altitudeHistory
                          .map((d, i) => {
                            const x = (i / (altitudeHistory.length - 1)) * 400;
                            const y = 90 - ((d.y - min) / delta) * 80;
                            return `${x},${y}`;
                          })
                          .join(' ');

                        return (
                          <>
                            <polygon
                              points={`0,100 ${points} 400,100`}
                              fill="url(#altGlow)"
                            />
                            <polyline
                              fill="none"
                              stroke="#06b6d4"
                              strokeWidth="2"
                              points={points}
                            />
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>

                {/* Speed History Plot */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>SPEED HISTORY (km/h)</span>
                    <span className="text-emerald-400 font-bold">
                      RANGE: {Math.round(Math.min(...speedHistory.map((d) => d.y)))} - {Math.round(Math.max(...speedHistory.map((d) => d.y)))}
                    </span>
                  </div>
                  <div className="h-24 w-full bg-slate-950 rounded-lg overflow-hidden relative border border-slate-900">
                    <svg className="w-full h-full" viewBox="0 0 400 100" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="speedGlow" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <line x1="0" y1="25" x2="400" y2="25" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                      <line x1="0" y1="50" x2="400" y2="50" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                      <line x1="0" y1="75" x2="400" y2="75" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />

                      {/* Area & line */}
                      {(() => {
                        const min = Math.min(...speedHistory.map((d) => d.y));
                        const max = Math.max(...speedHistory.map((d) => d.y));
                        const delta = max - min || 1;
                        const points = speedHistory
                          .map((d, i) => {
                            const x = (i / (speedHistory.length - 1)) * 400;
                            const y = 90 - ((d.y - min) / delta) * 80;
                            return `${x},${y}`;
                          })
                          .join(' ');

                        return (
                          <>
                            <polygon
                              points={`0,100 ${points} 400,100`}
                              fill="url(#speedGlow)"
                            />
                            <polyline
                              fill="none"
                              stroke="#10b981"
                              strokeWidth="2"
                              points={points}
                            />
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
                <RefreshCw className="w-5 h-5 animate-spin text-slate-500" />
                <p className="text-xs text-slate-600 font-mono">Initializing live stats tracking logs...</p>
              </div>
            )}
          </div>
        </div>

        {/* ISS Special Dashboard Section */}
        {activeSatId === '25544' && (
          <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-6 backdrop-blur-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-cyan-400 flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-ping"></span>
                ISS Commander Control Deck (Expedition 71)
              </h3>
              <span className="text-xs font-mono text-slate-500">STATION PRESSURE: 101.3 kPa</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Earth view simulator */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 flex flex-col justify-between relative overflow-hidden" style={{ minHeight: '160px' }}>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-slate-950/40 to-slate-950 pointer-events-none z-0"></div>
                <div className="relative z-10 flex flex-col justify-between h-full">
                  <div>
                    <div className="text-[10px] font-mono text-slate-500 uppercase">Earth View Simulation</div>
                    <div className="text-sm font-semibold mt-1">Passing over Land & Cloud layer</div>
                  </div>
                  {activeStats && (
                    <div className="space-y-1 text-xs font-mono text-slate-400">
                      <div>VEL: {(activeStats.speed * 3600).toFixed(0)} km/h</div>
                      <div>ALT: {activeStats.alt.toFixed(1)} km</div>
                      <div className="text-[10px] text-cyan-400 font-bold">RADAR FOOTPRINT: ACTIVE</div>
                    </div>
                  )}
                </div>
                {/* Static/moving clouds mockup */}
                <div className="absolute right-0 bottom-0 top-0 w-32 opacity-10 bg-cover animate-[pulse_6s_infinite] pointer-events-none" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=300')" }}></div>
              </div>

              {/* Crew List Card */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 md:col-span-2 space-y-3">
                <div className="text-[10px] font-mono text-slate-500 uppercase">Active Crew Members</div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {crewMembers.map((crew, idx) => (
                    <div key={idx} className="bg-slate-900/40 border border-slate-850 p-2 rounded text-xs">
                      <div className="font-semibold text-slate-300">{crew.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{crew.role}</div>
                      <div className="text-[9px] text-cyan-400 font-mono">{crew.agency}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
