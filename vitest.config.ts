/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';

// Canonical Vitest config — AgDR-0112 (Vitest as unit/component test runner) +
// AgDR-0111 (testing strategy pyramid/trophy with pyramid defaults).
// Coverage thresholds are a per-project ratchet (AgDR-0111 §8), NOT shipped
// here — see the note in the coverage block below. E2e is a thin top layer
// (Playwright, not counted here).
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.{test,spec}.{ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/e2e/**', '**/tests/e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/*.config.{ts,js,mjs,cjs}',
        '**/*.d.ts',
        '**/coverage/**',
        '**/e2e/**',
      ],
      // Coverage thresholds are a per-project ratchet (AgDR-0111 §8), not
      // shipped in the paved-road template. After your first
      // `vitest run --coverage`, add a `thresholds` block set just below the
      // measured values so a regression fails CI, then ratchet up as coverage
      // climbs — never above current. `thresholds.autoUpdate: true` can keep
      // the ratchet automatically. No authoritative source mandates a number
      // (Jest/Vitest ship the mechanism only; Fowler + Google advise against a
      // fixed target). The §1/§2 "70/20/10"-style weights are test mix, not
      // coverage.
    },
  },
});
