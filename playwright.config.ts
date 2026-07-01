import { defineConfig, devices } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const useProductionServer = fs.existsSync(path.join(__dirname, '.next', 'BUILD_ID')) && !!process.env.CI;
const webServerCommand = useProductionServer ? 'npm run start -- -p 3008' : 'npm run dev -- -p 3008';

console.log(`[Playwright Config] Using webServer command: "${webServerCommand}" (production build ${useProductionServer ? 'found' : 'not found, falling back to dev server'})`);

export default defineConfig({
  testDir: './test-utils/e2e',
  timeout: 60 * 1000, // Increased from 45s to 60s for slower CI environments
  expect: {
    timeout: 5000,
  },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'list',
  use: {
    actionTimeout: 0,
    baseURL: 'http://localhost:3008',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    /* Firefox has compositor/framebuffer mapping crashes in this headless environment.
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        launchOptions: {
          args: ['-safe-mode'],
          firefoxUserPrefs: {
            'webgl.disabled': true,
          },
          env: {
            ...process.env,
            MOZ_WEBRENDER: '0',
          },
        },
      },
    },
    */
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: {
    command: webServerCommand,
    url: 'http://localhost:3008',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
