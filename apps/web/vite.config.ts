import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import svgr from 'vite-plugin-svgr';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss(), svgr()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    strictPort: true,
    proxy: {
      '/api': {
        target: process.env.VITE_API_TARGET ?? 'http://127.0.0.1:8081',
        changeOrigin: true,
      },
      // socket.io multiplexes EVERY namespace (/messaging, /video-call, …) over the single
      // engine.io path /socket.io — io('/video-call') is a NAMESPACE whose WS still hits
      // /socket.io. Without this entry ALL realtime (chat + calls) fails to connect in dev.
      // rewriteWsOrigin (Vite's documented socket.io option) rewrites the WS handshake Origin
      // to the target, so the backend CSWSH allowlist must include that target origin:
      //   apps/api/.env →  CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:8081
      // (dev only; the prod reverse proxy is configured separately). The old per-namespace
      // entries were dead — the WS never hits /messaging or /video-call as a URL.
      '/socket.io': {
        target: process.env.VITE_API_TARGET ?? 'http://127.0.0.1:8081',
        changeOrigin: true,
        ws: true,
        rewriteWsOrigin: true,
      },
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router/')
          ) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/@tanstack/react-query/')) {
            return 'vendor-query';
          }
          if (id.includes('node_modules/framer-motion/')) {
            return 'vendor-motion';
          }
          if (id.includes('node_modules/@paper-design/')) {
            return 'vendor-shaders';
          }
        },
      },
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router', '@tanstack/react-query', 'zustand'],
  },
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: './src/test/setup.ts',
    exclude: ['e2e/**', 'node_modules/**', 'test/contract/**'],
    css: false,
    restoreMocks: true,
    clearMocks: true,
    retry: 3,
    // 20s (default 5s): the self-hosted runner is ~9x slower than local (measured
    // shard wall-time 175s vs ~20s) because 4 test shards + the sonar job's full
    // `vitest --coverage` run compete for CPU on one box. Interaction-heavy tests
    // (register-page userEvent) are fine locally but exceed 5s under that load.
    // The sonar concurrency is also cut (web-deploy.yml `needs: [test]`); this is
    // the headroom for the residual contention from the 4 parallel shards.
    testTimeout: 20_000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary', 'json', 'html', 'lcov'],
      reportsDirectory: './coverage/',
      exclude: [
        'node_modules/',
        'src/test/',
        '**/*.d.ts',
        '**/*.config.ts',
        '**/types.ts',
        'src/main.tsx',
        'src/vite-env.d.ts',
        // orval-generated API client + schemas (`Do not edit manually`): codegen
        // output, verified by `pnpm contract:check`, not unit tests. Counting its
        // ~549 thin wrapper files dragged global coverage below threshold and made
        // the sonar gate measure codegen volume instead of hand-written code.
        'src/api/generated/**',
      ],
      // AgDR-0111 §8 ratchet — set just below the current measured coverage
      // (hand-written code; generated orval client excluded) so a regression
      // fails CI; ratchet up as coverage climbs, never above current. Coverage
      // is a one-directional ratchet, not a mandated bar — there is no fixed
      // target (Jest/Vitest prescribe no number; Fowler + Google advise against
      // one). `coverage.thresholds.autoUpdate` can maintain the ratchet.
      thresholds: {
        lines: 26,
        functions: 19,
        branches: 16,
        statements: 25,
      },
    },
  },
});
