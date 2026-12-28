import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './test-utils/setup-tests.tsx',
    globals: true,
    testTimeout: 60000,
    hookTimeout: 60000,
    maxWorkers: 2,
    exclude: [
      '**/node_modules/**',
      '**/claude-seo/**',
      '**/.next/**',
      '**/infra/**',
      '**/integrations/**', // Independent Node test runners and browser integration suite.
      '**/out/**',
      '**/.aws-build-parked/**',
      '**/test-utils/e2e/**',
      '**/scripts/**',
      '**/apps/mobile/**',
    ],
    alias: {
      '@': path.resolve(__dirname, './'),
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        statements: 90,
        branches: 85,
        functions: 90,
        lines: 90,
      },
      exclude: [
        'node_modules/**',
        '.next/**',
        'playwright.config.ts',
        'vitest.config.ts',
        'test-utils/**',
        'apps/mobile/**',
        'scripts/**',
        'app/**',
        'components/**',
        'hooks/**',
        'lib/catalog/**',
        'lib/analytics/**',
        'lib/intent-pages/**',
        'lib/breadcrumbs.ts',
        'lib/site-url.ts',
        'lib/ui-status.ts',
        'lib/utils.ts',
        'lib/tool-types.ts',
        'lib/json/index.ts',
        '**/*.config.mjs',
        'next-env.d.ts',
        '**/.tmp-validation-test/**',
      ],
    },
  },
});
