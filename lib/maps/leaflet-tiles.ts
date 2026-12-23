/** CARTO is not used: its tiles now need a paid key and print a warning across the map without one. */
export type MapThemeId = 'satellite' | 'dark' | 'street' | 'terrain';

const OPEN_STREET_MAP = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
};

export interface MapTileTheme {
  id: MapThemeId;
  name: string;
  icon: string;
  url: string;
  attribution: string;
  subdomains?: string;
  /** Class on the tile layer, used to recolour the street map for the dark theme. */
  className?: string;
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
    name: 'Dark',
    icon: '🌑',
    ...OPEN_STREET_MAP,
    className: 'tv-map-dark',
  },
  street: {
    id: 'street',
    name: 'Street Map',
    icon: '🗺️',
    ...OPEN_STREET_MAP,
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
};

export const EARTH_SIMULATOR_THEMES: MapTileTheme[] = [
  MAP_TILE_THEMES.satellite,
  MAP_TILE_THEMES.dark,
  MAP_TILE_THEMES.street,
  MAP_TILE_THEMES.terrain,
];

/**
 * Creates a Leaflet tile layer with automatic CDN failover if upstream tiles fail to load
 * (e.g. corporate firewalls, CDN hiccups, or rate throttling).
 */
export function createResilientTileLayer(
  L: any,
  map: any,
  primaryId: MapThemeId = 'street',
  fallbackId: MapThemeId = 'satellite',
) {
  const primary = MAP_TILE_THEMES[primaryId] || MAP_TILE_THEMES.street;
  const fallback =
    MAP_TILE_THEMES[fallbackId === primary.id ? 'street' : fallbackId] || MAP_TILE_THEMES.satellite;

  const layer = L.tileLayer(primary.url, {
    attribution: primary.attribution,
    ...(primary.subdomains ? { subdomains: primary.subdomains } : {}),
    ...(primary.className ? { className: primary.className } : {}),
    maxZoom: primary.maxZoom,
    crossOrigin: 'anonymous',
  });

  let errorCount = 0;
  let switchedToFallback = false;
  let current = primary;

  const show = (theme: MapTileTheme) => {
    const container: HTMLElement | null = layer.getContainer?.() ?? null;
    if (container && current.className) container.classList.remove(current.className);
    if (container && theme.className) container.classList.add(theme.className);
    layer.options.className = theme.className ?? '';
    current = theme;
    layer.setUrl(theme.url);
  };

  layer.on('tileerror', () => {
    errorCount += 1;
    if (!switchedToFallback && errorCount >= 3 && current.url !== fallback.url) {
      switchedToFallback = true;
      show(fallback);
    }
  });

  layer.on('tileload', () => {
    if (!switchedToFallback && errorCount > 0) {
      errorCount = 0;
    }
  });

  layer._tvSwitchTheme = (nextId: MapThemeId) => {
    const next = MAP_TILE_THEMES[nextId];
    if (!next || current.id === next.id) return;
    errorCount = 0;
    switchedToFallback = false;
    show(next);
  };

  if (map) {
    layer.addTo(map);
  }
  return layer;
}
