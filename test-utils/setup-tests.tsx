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

// Mock Canvas getContext
HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
  drawImage: vi.fn(),
  fillRect: vi.fn(),
  clearRect: vi.fn(),
  getImageData: vi.fn(() => ({
    data: new Uint8ClampedArray(4),
  })),
  putImageData: vi.fn(),
  createImageData: vi.fn(() => ({})),
  setTransform: vi.fn(),
  drawImageWithCanvas: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
  fill: vi.fn(),
  scale: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
  measureText: vi.fn(() => ({ width: 100 })),
  fillText: vi.fn(),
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
