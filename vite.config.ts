import { defineConfig } from 'vitest/config';

export default defineConfig({
  server: { port: 5183, strictPort: false },
  build: { target: 'es2022', outDir: 'dist/studio' },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
