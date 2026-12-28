import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Rutas relativas: sirve en GitHub Pages, Cloudflare Pages o un subdominio
  base: './',
  server: {
    host: true,
    port: 5173,
    strictPort: true,
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
