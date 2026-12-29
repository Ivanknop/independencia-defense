import { defineConfig } from '@playwright/test';

/** Sin placa de video, como en GitHub, cada cuadro tarda mucho más en dibujarse. */
const enGitHub = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'tests/humo',
  fullyParallel: true,
  timeout: enGitHub ? 300_000 : 120_000,
  expect: { timeout: enGitHub ? 30_000 : 10_000 },
  use: { baseURL: 'http://localhost:4173', contextOptions: { reducedMotion: 'reduce' } },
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
