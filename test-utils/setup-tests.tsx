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

// Mock Monaco Editor because it loads asynchronously and fails in jsdom
vi.mock('@monaco-editor/react', () => {
  return {
    default: function MockEditor({ value, onChange, placeholder }: any) {
      return (
        <textarea
          data-testid="mock-monaco-editor"
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          placeholder={placeholder}
        />
      );
    },
  };
});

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
vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: { children: React.ReactNode }) => React.createElement('div', { 'data-testid': 'r3f-canvas' }, children),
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
  Environment: () => null,
}));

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
