import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/humo',
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4173' },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1280, height: 720 } } },
    { name: 'celular', use: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});
