import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const normalizePath = (p) => typeof p === 'string' ? p.replace(/\\/g, '/') : false;

let satelliteWasmPath = false;
let satelliteBaseReleasePath = false;
let satellitePthreadsReleasePath = false;
try {
  satelliteWasmPath = require.resolve('satellite.js/dist/wasm/index.js');
} catch (e) {
  // Ignore
}
try {
  satelliteBaseReleasePath = require.resolve('satellite.js/wasm-build/base-release/index.js');
} catch (e) {
  // Ignore
}
try {
  satellitePthreadsReleasePath = require.resolve('satellite.js/wasm-build/pthreads-release/index.js');
} catch (e) {
  // Ignore
}

const isStaticExport = process.env.NEXT_OUTPUT_EXPORT === 'true';

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(isStaticExport
    ? {
        output: 'export',
        images: { unoptimized: true },
        typescript: { ignoreBuildErrors: true },
      }
    : {}),
  reactStrictMode: true,
  devIndicators: false,
  webpack: (config, { isServer, webpack }) => {
    // Disable node-canvas module resolution globally since Konva only needs it in native Node contexts
    config.resolve.fallback = {
      ...config.resolve.fallback,
      canvas: false,
    };

    // Apply satellite.js WASM ignores/aliases globally for both server and browser
    config.resolve.alias = {
      ...config.resolve.alias,
      'satellite.js/dist/wasm/index.js': false,
      'satellite.js/wasm-build/base-release/index.js': false,
      'satellite.js/wasm-build/pthreads-release/index.js': false,
      ...(satelliteWasmPath ? { 
        [satelliteWasmPath]: false, 
        [normalizePath(satelliteWasmPath)]: false 
      } : {}),
      ...(satelliteBaseReleasePath ? { 
        [satelliteBaseReleasePath]: false, 
        [normalizePath(satelliteBaseReleasePath)]: false 
      } : {}),
      ...(satellitePthreadsReleasePath ? { 
        [satellitePthreadsReleasePath]: false, 
        [normalizePath(satellitePthreadsReleasePath)]: false 
      } : {}),
    };

    config.plugins.push(
      new webpack.IgnorePlugin({
        resourceRegExp: /wasm-build|pthreads-release|dist[\\/]wasm/,
        contextRegExp: /satellite\.js/,
      }),
      new webpack.NormalModuleReplacementPlugin(
        /wasm-build|pthreads-release|dist[\\/]wasm/,
        path.resolve('./lib/empty-mock.js')
      )
    );

    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        module: false,
        worker_threads: false,
        child_process: false,
        process: false,
      };
      config.resolve.alias = {
        ...config.resolve.alias,
        'node:module': false,
        'node:worker_threads': false,
        'node:child_process': false,
        'node:process': false,
      };
      config.plugins.push(
        new webpack.IgnorePlugin({
          resourceRegExp: /^node:/,
        })
      );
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
      'satellite.js/wasm-build/base-release/index.js': './lib/empty-mock.js',
      'satellite.js/wasm-build/pthreads-release/index.js': './lib/empty-mock.js',
    },
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  async redirects() {
    if (isStaticExport) return [];
    return [
      { source: '/changelog', destination: '/blog', permanent: true },
      { source: '/blog/engineering-search-intent-alias-engine', destination: '/blog', permanent: true },
      {
        source: '/sitemap_index.xml',
        destination: '/sitemap.xml',
        permanent: true,
      },
      {
        source: '/sitemap-index.xml',
        destination: '/sitemap.xml',
        permanent: true,
      },
      {
        source: '/wp-sitemap.xml',
        destination: '/sitemap.xml',
        permanent: true,
      },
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
      {
        source: '/tools/email-generator',
        destination: '/tools/ai-email-writer',
        permanent: true,
      },
      {
        source: '/tools/jpg-png-converter',
        destination: '/tools/universal-image-converter?from=jpg&to=png',
        permanent: true,
      },
      {
        source: '/tools/jpg-webp-converter',
        destination: '/tools/universal-image-converter?from=jpg&to=webp',
        permanent: true,
      },
      // Merged or retired in 2.0
      { source: '/tools/demo-minifier', destination: '/tools/code-minifier', permanent: true },
      { source: '/demo-minifier', destination: '/tools/code-minifier', permanent: true },
      { source: '/tools/demo-formatter', destination: '/tools/code-formatter', permanent: true },
      { source: '/demo-formatter', destination: '/tools/code-formatter', permanent: true },
      { source: '/tools/pdf-signature-verifier', destination: '/categories/pdf-tools', permanent: true },
      { source: '/pdf-signature-verifier', destination: '/categories/pdf-tools', permanent: true },
      { source: '/tools/pdf-password-remover', destination: '/tools/pdf-unlocker', permanent: true },
      { source: '/pdf-password-remover', destination: '/tools/pdf-unlocker', permanent: true },
      { source: '/tools/random-text-generator', destination: '/tools/lorem-ipsum-generator', permanent: true },
      { source: '/random-text-generator', destination: '/tools/lorem-ipsum-generator', permanent: true },
      { source: '/tools/energy-cost-calculator', destination: '/tools/power-consumption-calculator', permanent: true },
      { source: '/energy-cost-calculator', destination: '/tools/power-consumption-calculator', permanent: true },
      { source: '/tools/fuel-efficiency-converter', destination: '/tools/fuel-economy-converter', permanent: true },
      { source: '/tools/line-counter', destination: '/tools/word-counter-pro', permanent: true },
      { source: '/line-counter', destination: '/tools/word-counter-pro', permanent: true },
      { source: '/tools/trip-cost-calculator', destination: '/tools/road-trip-planner-calculator', permanent: true },
      { source: '/trip-cost-calculator', destination: '/tools/road-trip-planner-calculator', permanent: true },
      { source: '/jpg-png-converter', destination: '/tools/universal-image-converter?from=jpg&to=png', permanent: true },
      { source: '/jpg-webp-converter', destination: '/tools/universal-image-converter?from=jpg&to=webp', permanent: true },
      {
        source: '/tools/base64-decoder',
        destination: '/tools/base64-encoder-decoder',
        permanent: true,
      },
      {
        source: '/base64-decoder',
        destination: '/tools/base64-encoder-decoder',
        permanent: true,
      },
      {
        source: '/tools/pdf-highlighter',
        destination: '/tools/pdf-signer',
        permanent: true,
      },
      {
        source: '/tools/pdf-redactor',
        destination: '/categories/pdf-tools',
        permanent: true,
      },
      {
        source: '/tools/image-annotator',
        destination: '/tools/annotation-viewer',
        permanent: true,
      },
      {
        source: '/tools/loan-emi-calculator',
        destination: '/tools/emi-calculator',
        permanent: true,
      },
      {
        source: '/tools/space-explorations',
        destination: '/categories/space-astronomy-tools',
        permanent: true,
      },
      {
        source: '/tools/gravity-simulator',
        destination: '/tools/what-if-gravity-doubled',
        permanent: true,
      },
      {
        source: '/tools/calorie-deficit-calculator',
        destination: '/tools/calorie-calculator',
        permanent: true,
      },
      {
        source: '/tools/tdee-calculator',
        destination: '/tools/bmr-calculator',
        permanent: true,
      },
      {
        source: '/routes',
        destination: '/tools',
        permanent: true,
      },
      // Permanent 301 redirects for decommissioned tools and categories
      {
        source: '/tools/video-editor',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/tools/biodata-maker',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/tools/resume-builder',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/tools/ai-resume-builder',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/categories/video-tools',
        destination: '/categories',
        permanent: true,
      },
      {
        source: '/categories/design-studio',
        destination: '/categories',
        permanent: true,
      },
      {
        source: '/studio',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/studio/:path*',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/free-biodata-maker',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/marriage-biodata-maker-free',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/free-resume-builder',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/trim-video-online-free',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/crop-video-online',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/video-to-mp3',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/extract-audio-from-video',
        destination: '/tools',
        permanent: true,
      },
    ];
  },

  async headers() {
    if (isStaticExport) return [];
    return [
      // Allow Cross-Origin Next.js RSC requests and preflight checks across all routes and subdomains
      {
        source: '/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, OPTIONS, HEAD, POST, PUT, DELETE, PATCH' },
          { key: 'Access-Control-Allow-Headers', value: '*, rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, next-url, next-action, x-nextjs-data, x-vercel-sc-headers, x-middleware-prefetch, content-type, accept, x-requested-with, sentry-trace, baggage, authorization, cache-control, pragma' },
          { key: 'Access-Control-Max-Age', value: '86400' },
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
      {
        source: '/libs/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/.well-known/api-catalog',
        headers: [
          { key: 'Content-Type', value: 'application/linkset+json; charset=utf-8' },
        ],
      },
      // Security headers for standard routes (excluding embeds)
      {
        source: '/((?!embed).*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), display-capture=(self), geolocation=(self)' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Vary', value: 'Accept' },
          { key: 'Content-Signal', value: 'search=yes, ai-input=yes, ai-train=no' },
          { key: 'Link', value: '</llms.txt>; rel="alternate"; type="text/markdown", </.well-known/ai-catalog.json>; rel="ai-catalog", </.well-known/agent-card.json>; rel="agent-card", </.well-known/mcp-server-card.json>; rel="mcp-server-card"' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "media-src 'self' blob: https:",
              // unsafe-eval required for ACE Editor (code/JSON tools) and Web Workers
              // cdn.jsdelivr.net retained only for tesseract.js OCR language model downloads
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms https://*.clarity.ms https://cdn.vercel-insights.com https://cdn.jsdelivr.net",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "img-src 'self' data: blob: https:",
              "worker-src 'self' blob:",
              "connect-src 'self' http://localhost:* ws://localhost:* http://*.localhost:* ws://*.localhost:* https://toolvines.com https://*.toolvines.com wss://*.toolvines.com https://*.dev.toolvines.com https://open.er-api.com https://api.frankfurter.app https://www.google-analytics.com https://region1.analytics.google.com https://vitals.vercel-insights.com https://va.vercel-scripts.com https://cdn.jsdelivr.net https://date.nager.at https://openholidaysapi.org https://restcountries.com https://api.restcountries.com https://raw.githubusercontent.com https://*.clarity.ms https://c.bing.com https://api.openai.com https://api.groq.com https://generativelanguage.googleapis.com https://fdo.rocketlaunch.live https://ll.thespacedevs.com https://api.wheretheiss.at https://freeipapi.com https://ipwho.is https://ipapi.co https://dns.google https://cloudflare-dns.com https://images.unsplash.com",
              "frame-ancestors 'self'",
            ].join('; '),
          },
        ],
      },
      // Security headers for embeddable routes (allows iframe embedding)
      {
        source: '/embed/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), display-capture=(self), geolocation=(self)' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Vary', value: 'Accept' },
          { key: 'Content-Signal', value: 'search=yes, ai-input=yes, ai-train=no' },
          { key: 'Link', value: '</llms.txt>; rel="alternate"; type="text/markdown", </.well-known/ai-catalog.json>; rel="ai-catalog", </.well-known/agent-card.json>; rel="agent-card", </.well-known/mcp-server-card.json>; rel="mcp-server-card"' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "media-src 'self' blob: https:",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms https://*.clarity.ms https://cdn.vercel-insights.com https://cdn.jsdelivr.net",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "img-src 'self' data: blob: https:",
              "worker-src 'self' blob:",
              "connect-src 'self' http://localhost:* ws://localhost:* http://*.localhost:* ws://*.localhost:* https://toolvines.com https://*.toolvines.com wss://*.toolvines.com https://*.dev.toolvines.com https://open.er-api.com https://api.frankfurter.app https://www.google-analytics.com https://region1.analytics.google.com https://vitals.vercel-insights.com https://va.vercel-scripts.com https://cdn.jsdelivr.net https://date.nager.at https://openholidaysapi.org https://restcountries.com https://api.restcountries.com https://raw.githubusercontent.com https://*.clarity.ms https://c.bing.com https://api.openai.com https://api.groq.com https://generativelanguage.googleapis.com https://fdo.rocketlaunch.live https://ll.thespacedevs.com https://api.wheretheiss.at https://freeipapi.com https://ipwho.is https://ipapi.co https://dns.google https://cloudflare-dns.com https://images.unsplash.com",
              "frame-ancestors *",
            ].join('; '),
          },
        ],
      },
    ];
  },
}

export default nextConfig
