import { defineConfig } from '@playwright/test';

/** Sin placa de video, WebGL se emula y cada cuadro tarda mucho más: se dibuja sin él, salvo en `webgl`. */
const sinWebgl = { launchOptions: { args: ['--disable-3d-apis'] } };
const escritorio = { viewport: { width: 1280, height: 720 } };
const celular = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };

export default defineConfig({
  testDir: 'tests/humo',
  fullyParallel: true,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  use: { baseURL: 'http://localhost:4173', contextOptions: { reducedMotion: 'reduce' } },
  projects: [
    { name: 'escritorio', use: { ...escritorio, ...sinWebgl } },
    { name: 'celular', use: { ...celular, ...sinWebgl } },
    { name: 'webgl', use: celular, grep: /@webgl/ },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
});
