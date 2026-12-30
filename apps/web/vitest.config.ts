import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Jangan baca apps/web/.env lokal saat unit test agar seluruh test web hermetik seperti di CI
  envDir: false,
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.spec.{ts,tsx}'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});

