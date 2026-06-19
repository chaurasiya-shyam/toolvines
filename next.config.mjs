import path from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  webpack: (config, { isServer }) => {
    if (isServer) {
      const existing = Array.isArray(config.externals)
        ? config.externals
        : config.externals ? [config.externals] : [];
      config.externals = [
        ...existing,
        ({ request }, callback) => {
          if (request?.startsWith('node:')) return callback(null, `commonjs ${request}`);
          callback();
        },
      ];
    }
    if (!isServer) {
      const mockPath = path.resolve(process.cwd(), 'lib/empty-mock.js');
      config.resolve.fallback = {
        ...config.resolve.fallback,
        module: false,
        worker_threads: false,
        child_process: false,
        process: false,
      };
      config.resolve.alias = {
        ...config.resolve.alias,
        'node:module': mockPath,
        'node:worker_threads': mockPath,
        'node:child_process': mockPath,
        'node:process': mockPath,
        'satellite.js/dist/wasm/index.js': mockPath,
      };
    }
    return config;
  },
  turbopack: {
    resolveAlias: {
      'node:module': './lib/empty-mock.js',
      'node:worker_threads': './lib/empty-mock.js',
      'node:child_process': './lib/empty-mock.js',
      'node:process': './lib/empty-mock.js',
      'satellite.js/dist/wasm/index.js': './lib/empty-mock.js',
    },
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'd3', 'framer-motion'],
  },
  async redirects() {
    return [
      {
        source: '/image-to-:target(\\d+kb)',
        destination: '/image-to/:target',
        permanent: true,
      },
      {
        source: '/compress-image-to-:target(\\d+kb)',
        destination: '/image-to/:target',
        permanent: true,
      },
    ];
  },

  async headers() {
    return [
      // 1-year immutable cache for versioned static assets
      {
        source: '/_next/static/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/fonts/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/icons/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      // Security headers for all routes
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              // unsafe-eval required for Monaco Editor (code/JSON tools)
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.clarity.ms https://cdn.vercel-insights.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "img-src 'self' data: blob: https:",
              "worker-src 'self' blob:",
              "connect-src 'self' https://www.google-analytics.com https://region1.analytics.google.com https://vitals.vercel-insights.com https://va.vercel-scripts.com",
              "frame-ancestors 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
}

export default nextConfig
