import '@testing-library/jest-dom';
import { vi } from 'vitest';
import React from 'react';

// Polyfill Blob.prototype.arrayBuffer for jsdom
if (typeof Blob !== 'undefined' && !Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = async function (this: Blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(this);
    });
  };
}

// Mock matchMedia (used in responsive hooks/layouts)
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock ResizeObserver
class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.ResizeObserver = MockResizeObserver;

// Mock URL createObjectURL / revokeObjectURL
if (typeof window !== 'undefined') {
  window.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
  window.URL.revokeObjectURL = vi.fn();

  // Seed localStorage with mock REST Countries data to prevent asynchronous fetch
  // calls on mount, which trigger act(...) warnings and TypeError invalid URL.
  const mockCountries = {
    'India': {
      name: 'India',
      cca2: 'IN',
      cca3: 'IND',
      flag: '🇮🇳',
      population: 1441719800,
      density: 435,
      birthRate: 16.5,
      deathRate: 7.3,
      lifeExpectancy: 70.8,
      medianAge: 28.7,
    },
    'China': {
      name: 'China',
      cca2: 'CN',
      cca3: 'CHN',
      flag: '🇨🇳',
      population: 1409670000,
      density: 150,
      birthRate: 6.4,
      deathRate: 7.9,
      lifeExpectancy: 78.2,
      medianAge: 38.4,
    },
    'United States': {
      name: 'United States',
      cca2: 'US',
      cca3: 'USA',
      flag: '🇺🇸',
      population: 341814000,
      density: 37,
      birthRate: 11.0,
      deathRate: 8.3,
      lifeExpectancy: 77.5,
      medianAge: 38.5,
    }
  };
  window.localStorage.setItem('tv_rest_countries', JSON.stringify({
    data: mockCountries,
    timestamp: Date.now()
  }));
}

// Mock Canvas getContext — include all methods used by components
HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
  drawImage: vi.fn(),
  fillRect: vi.fn(),
  strokeRect: vi.fn(),
  clearRect: vi.fn(),
  getImageData: vi.fn(() => ({
    data: new Uint8ClampedArray(4),
  })),
  putImageData: vi.fn(),
  createImageData: vi.fn(() => ({})),
  setTransform: vi.fn(),
  drawImageWithCanvas: vi.fn(),
  beginPath: vi.fn(),
  closePath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  arc: vi.fn(),
  roundRect: vi.fn(),
  stroke: vi.fn(),
  fill: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  scale: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
  measureText: vi.fn(() => ({ width: 100 })),
  fillText: vi.fn(),
  strokeText: vi.fn(),
  createLinearGradient: vi.fn(() => ({
    addColorStop: vi.fn(),
  })),
  createRadialGradient: vi.fn(() => ({
    addColorStop: vi.fn(),
  })),
  fillStyle: '',
  strokeStyle: '',
  lineWidth: 1,
  font: '',
  textAlign: 'start' as CanvasTextAlign,
  globalAlpha: 1,
  shadowColor: '',
  shadowBlur: 0,
  canvas: { toDataURL: vi.fn(() => 'data:image/png;base64,mock') },
  toDataURL: vi.fn(() => 'data:image/png;base64,mock'),
});

// Mock Next.js dynamic loading so it renders synchronously/resolves correctly in tests
vi.mock('next/dynamic', () => {
  return {
    default: (loader: any) => {
      let resolvedComponent: any = null;

      loader().then((module: any) => {
        resolvedComponent = module.default;
      }).catch(() => {});

      const LazyComponent = (props: any) => {
        const [Component, setComponent] = React.useState(() => resolvedComponent);

        React.useEffect(() => {
          if (!Component) {
            loader().then((module: any) => {
              setComponent(() => module.default);
            });
          }
        }, [Component]);

        if (!Component) {
          return null;
        }

        return <Component {...props} />;
      };

      return LazyComponent;
    },
  };
});

// Mock Next.js router
vi.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: vi.fn(),
      replace: vi.fn(),
      prefetch: vi.fn(),
    };
  },
  usePathname() {
    return '/';
  },
  useSearchParams() {
    return new URLSearchParams();
  },
}));

// Mock @vercel/analytics and speed insights
vi.mock('@vercel/analytics/react', () => ({
  Analytics: () => null,
}));
vi.mock('@vercel/speed-insights/next', () => ({
  SpeedInsights: () => null,
}));

// Mock ACE Editor because it loads asynchronously and fails in jsdom
vi.mock('react-ace', () => {
  return {
    default: function MockAceEditor({ value, onChange, placeholder, readOnly }: any) {
      return (
        <textarea
          data-testid="mock-ace-editor"
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
        />
      );
    },
  };
});

// Mock ACE builds - prevent dynamic imports in tests
vi.mock('ace-builds/src-noconflict/mode-json', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-javascript', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-typescript', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-python', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-yaml', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-xml', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-csharp', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-golang', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-graphqlschema', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-java', () => ({}));
vi.mock('ace-builds/src-noconflict/mode-rust', () => ({}));
vi.mock('ace-builds/src-noconflict/theme-github', () => ({}));
vi.mock('ace-builds/src-noconflict/theme-one_dark', () => ({}));
vi.mock('ace-builds/src-noconflict/ext-language_tools', () => ({}));

// Mock useToolAnalytics
vi.mock('@/hooks/useToolAnalytics', () => ({
  useToolAnalytics: () => ({
    trackStarted: vi.fn(),
    trackCompleted: vi.fn(),
    trackFailed: vi.fn(),
    trackPresetUsed: vi.fn(),
  }),
}));

// Mock @react-three/fiber — the reconciler crashes at module load time in jsdom
// because react-reconciler cannot find ReactCurrentOwner on the server-side React bundle.
const originalConsoleError = console.error;
console.error = (...args: any[]) => {
  if (
    typeof args[0] === 'string' &&
    (args[0].includes('is using incorrect casing. Use PascalCase for React components') ||
     args[0].includes('Warning: <%s /> is using incorrect casing'))
  ) {
    return;
  }
  originalConsoleError(...args);
};

vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: { children?: React.ReactNode }) => React.createElement('div', { 'data-testid': 'r3f-canvas' }, children),
  useThree: () => ({
    camera: { position: { lerp: vi.fn(), set: vi.fn() }, lookAt: vi.fn() },
    gl: { setSize: vi.fn(), render: vi.fn() },
    scene: {},
    size: { width: 800, height: 600 },
  }),
  useFrame: vi.fn(),
  extend: vi.fn(),
}));

// Mock @react-three/drei — depends on @react-three/fiber internals
vi.mock('@react-three/drei', () => ({
  OrbitControls: () => null,
  Stars: () => null,
  Html: ({ children }: { children: React.ReactNode }) => React.createElement('div', null, children),
  Text: ({ children }: { children: React.ReactNode }) => React.createElement('span', null, children),
  useGLTF: vi.fn(() => ({ scene: {}, nodes: {}, materials: {} })),
  useTexture: vi.fn(() => ({})),
  PerspectiveCamera: () => null,
}));

// Mock react-konva to prevent JSDOM loading node-canvas binary
vi.mock('react-konva', () => {
  return {
    Stage: ({ children, ...props }: any) => React.createElement('div', { 'data-testid': 'mock-stage', ...props }, children),
    Layer: ({ children, ...props }: any) => React.createElement('div', { 'data-testid': 'mock-layer', ...props }, children),
    Rect: (props: any) => React.createElement('div', { 'data-testid': 'mock-rect', ...props }),
    Circle: (props: any) => React.createElement('div', { 'data-testid': 'mock-circle', ...props }),
    Ellipse: (props: any) => React.createElement('div', { 'data-testid': 'mock-ellipse', ...props }),
    Star: (props: any) => React.createElement('div', { 'data-testid': 'mock-star', ...props }),
    Arrow: (props: any) => React.createElement('div', { 'data-testid': 'mock-arrow', ...props }),
    Line: (props: any) => React.createElement('div', { 'data-testid': 'mock-line', ...props }),
    Text: (props: any) => React.createElement('div', { 'data-testid': 'mock-text', ...props }),
    Image: (props: any) => React.createElement('div', { 'data-testid': 'mock-image', ...props }),
    Transformer: (props: any) => React.createElement('div', { 'data-testid': 'mock-transformer', ...props }),
  };
});

vi.mock('konva', () => {
  return {
    default: {
      Util: {
        getRandomColor: () => '#000000',
      },
    },
  };
});

// Mock CurrencyContext so components using useCurrency() don't throw
// when rendered without a CurrencyProvider wrapper in unit tests.
vi.mock('@/lib/contexts/CurrencyContext', () => ({
  CurrencyProvider: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
  useCurrency: () => ({
    currencySymbol: '₹',
    currencyCode: 'INR',
    setCurrency: vi.fn(),
  }),
}));

// Mock HTMLCanvasElement.prototype.toDataURL for jsdom compatibility
HTMLCanvasElement.prototype.toDataURL = vi.fn().mockReturnValue('data:image/png;base64,mock');

// Mock HTMLAnchorElement.prototype.click to prevent jsdom navigation unimplemented errors
if (typeof window !== 'undefined') {
  HTMLAnchorElement.prototype.click = vi.fn();
}

// Mock global fetch to handle relative and external APIs cleanly in test environments
const originalFetch = global.fetch;
global.fetch = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string'
    ? input
    : input instanceof URL
      ? input.toString()
      : (input as any).url || '';

  const createMockResponse = (body: string, responseInit?: ResponseInit) => {
    if (typeof Response !== 'undefined') {
      return new Response(body, responseInit);
    }
    return {
      ok: (responseInit?.status || 200) >= 200 && (responseInit?.status || 200) < 300,
      status: responseInit?.status || 200,
      text: () => Promise.resolve(body),
      json: () => Promise.resolve(JSON.parse(body)),
      headers: new Headers(responseInit?.headers),
    } as unknown as Response;
  };

  if (url.includes('/api/satellite-data')) {
    return Promise.resolve(createMockResponse(''));
  }

  if (url.includes('/api/countries')) {
    const mockCountries = [
      {
        names: { common: 'India' },
        name: { common: 'India' },
        population: 1441719800,
        area: 3287263,
        cca2: 'IN',
        cca3: 'IND',
        flag: { png: 'https://flagcdn.com/w320/in.png' }
      },
      {
        names: { common: 'China' },
        name: { common: 'China' },
        population: 1409670000,
        area: 9596961,
        cca2: 'CN',
        cca3: 'CHN',
        flag: { png: 'https://flagcdn.com/w320/cn.png' }
      },
      {
        names: { common: 'United States' },
        name: { common: 'United States' },
        population: 341814000,
        area: 9833517,
        cca2: 'US',
        cca3: 'USA',
        flag: { png: 'https://flagcdn.com/w320/us.png' }
      }
    ];
    return Promise.resolve(createMockResponse(JSON.stringify({
      data: {
        objects: mockCountries
      }
    }), {
      headers: { 'Content-Type': 'application/json' }
    }));
  }

  if (url.includes('api.worldbank.org') || url.includes('/api/worldbank')) {
    return Promise.resolve(createMockResponse(JSON.stringify([
      { page: 1, pages: 1, per_page: 50, total: 1 },
      [
        {
          indicator: { id: 'generic', value: 'Mock Indicator' },
          country: { id: 'IN', value: 'India' },
          countryiso3code: 'IND',
          date: '2022',
          value: 16.5,
          unit: '',
          obs_status: '',
          decimal: 1
        }
      ]
    ]), {
      headers: { 'Content-Type': 'application/json' }
    }));
  }

  if (url.includes('/api/feedback')) {
    return Promise.resolve(createMockResponse(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    }));
  }

  if (url.includes('api.nasa.gov') || url.includes('/api/space-apod')) {
    return Promise.resolve(createMockResponse(JSON.stringify({
      title: 'Mock Astronomy Picture of the Day',
      url: 'https://images.unsplash.com/photo-1543722530-d2c3201371e7?w=800&auto=format&fit=crop&q=80',
      explanation: 'This is a mock explanation for testing.',
      media_type: 'image'
    }), {
      headers: { 'Content-Type': 'application/json' }
    }));
  }

  if (url.includes('api.wheretheiss.at')) {
    return Promise.resolve(createMockResponse(JSON.stringify({
      latitude: 0,
      longitude: 0,
      altitude: 400,
      velocity: 28000,
      timestamp: Date.now() / 1000
    }), {
      headers: { 'Content-Type': 'application/json' }
    }));
  }

  if (originalFetch) {
    try {
      return originalFetch(input, init);
    } catch (e) {
      return Promise.reject(e);
    }
  }

  return Promise.reject(new TypeError(`Failed to parse URL from ${url}`));
});

