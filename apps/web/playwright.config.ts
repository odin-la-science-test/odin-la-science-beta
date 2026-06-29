import { defineConfig, devices } from '@playwright/test';

const PORT = process.env.PLAYWRIGHT_PORT ?? '3000';

// In CI, use vite preview (pre-built static files) — eliminates on-demand Vite
// compilation delays that caused E2E flakiness on the self-hosted VPS runner.
// Locally, use vite dev (hot reload, no build step required).
const webServerCommand = process.env.CI
  ? `npm run preview -- --port ${PORT}`
  : `npm run dev -- --port ${PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'html',
  timeout: 60_000,
  workers: process.env.CI ? 2 : undefined,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // WebRTC e2e: feed a synthetic stream to getUserMedia + auto-grant cam/mic so
        // video-call specs run headless without real devices. Canonical Chromium flags
        // (https://webrtc.github.io/webrtc-org/testing/); harmless for non-media specs.
        launchOptions: {
          args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
        },
      },
    },
  ],
  webServer: {
    command: webServerCommand,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
