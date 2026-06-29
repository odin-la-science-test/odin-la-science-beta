import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// AgDR-0117 — component layer of the two-layer VRT stack: @storybook/addon-vitest
// turns every story into a Vitest browser-mode test (real Chromium via Playwright),
// covering render + play() interactions. (No story-level axe pass runs here:
// @storybook/addon-a11y is not installed — optional per AgDR-0116; the a11y stack
// of AgDR-0118 currently relies on its other two layers.) The page/visual-snapshot
// layer is Playwright `toHaveScreenshot` (e2e/visual.spec.ts). Run via
// `pnpm test:storybook` (needs `playwright install chromium`); its own config so
// the fast happy-dom unit suite (vite.config.ts) stays browserless.
//
// Keep the app's real build pipeline (React plugin, Tailwind v4, svgr, @/ alias)
// so stories render + React interops in the browser, but STRIP the unit suite's
// `test` block — its jsdom env + MSW setupFile (imports node:http) breaks browser
// mode. The addon auto-applies preview annotations since Storybook 10.3, so no
// setup file is needed.
const { test: _unitTestConfig, ...viteBuild } = viteConfig;

export default mergeConfig(
  viteBuild,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          plugins: [
            storybookTest({
              configDir: path.join(dirname, '.storybook'),
              storybookScript: 'pnpm storybook --no-open',
            }),
          ],
          test: {
            name: 'storybook',
            browser: {
              enabled: true,
              provider: playwright({}),
              headless: true,
              instances: [{ browser: 'chromium' }],
            },
          },
        },
      ],
    },
  }),
);
