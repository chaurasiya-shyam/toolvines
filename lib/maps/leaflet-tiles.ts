export type MapThemeId = 'satellite' | 'dark' | 'voyager' | 'terrain' | 'osm';

export interface MapTileTheme {
  id: MapThemeId;
  name: string;
  icon: string;
  url: string;
  attribution: string;
  subdomains?: string;
  maxZoom: number;
}

export const MAP_TILE_THEMES: Record<MapThemeId, MapTileTheme> = {
  satellite: {
    id: 'satellite',
    name: 'Satellite Imagery',
    icon: '🛰️',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, Maxar, Earthstar Geographics',
    maxZoom: 18,
  },
  dark: {
    id: 'dark',
    name: 'Sleek Dark',
    icon: '🌑',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 19,
  },
  voyager: {
    id: 'voyager',
    name: 'Voyager Light',
    icon: '🗺️',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 19,
  },
  terrain: {
    id: 'terrain',
    name: 'Terrain & Relief',
    icon: '⛰️',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Style: &copy; OpenTopoMap',
    subdomains: 'abc',
    maxZoom: 17,
  },
  osm: {
    id: 'osm',
    name: 'Classic Street',
    icon: '🌐',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
};

export const EARTH_SIMULATOR_THEMES: MapTileTheme[] = [
  MAP_TILE_THEMES.satellite,
  MAP_TILE_THEMES.dark,
  MAP_TILE_THEMES.voyager,
  MAP_TILE_THEMES.terrain,
];

/**
 * Creates a Leaflet tile layer with automatic CDN failover if upstream tiles fail to load
 * (e.g. corporate firewalls, CDN hiccups, or rate throttling).
 */
export function createResilientTileLayer(
  L: any,
  map: any,
  primaryId: MapThemeId = 'voyager',
  fallbackId: MapThemeId = 'satellite',
) {
  const primary = MAP_TILE_THEMES[primaryId] || MAP_TILE_THEMES.voyager;
  const fallback =
    MAP_TILE_THEMES[fallbackId === primary.id ? 'voyager' : fallbackId] || MAP_TILE_THEMES.satellite;

  const layer = L.tileLayer(primary.url, {
    attribution: primary.attribution,
    ...(primary.subdomains ? { subdomains: primary.subdomains } : {}),
    maxZoom: primary.maxZoom,
    crossOrigin: 'anonymous',
  });

  let errorCount = 0;
  let switchedToFallback = false;

  layer.on('tileerror', () => {
    errorCount += 1;
    if (!switchedToFallback && errorCount >= 3 && layer._url !== fallback.url) {
      switchedToFallback = true;
      layer.setUrl(fallback.url);
    }
  });

  layer.on('tileload', () => {
    if (!switchedToFallback && errorCount > 0) {
      errorCount = 0;
    }
  });

  layer._tvSwitchTheme = (nextId: MapThemeId) => {
    const next = MAP_TILE_THEMES[nextId];
    if (!next || layer._url === next.url) return;
    errorCount = 0;
    switchedToFallback = false;
    layer.setUrl(next.url);
  };

  if (map) {
    layer.addTo(map);
  }
  return layer;
}
