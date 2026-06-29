// jest-dom matchers for Vitest (.toBeInTheDocument(), .toBeVisible(), etc.)
// Ref: https://github.com/testing-library/jest-dom#with-vitest
// MSW — network mock (recommended by RTL docs)
// Doc: https://mswjs.io/docs/integrations/node
import { cleanup } from '@testing-library/react';

import i18n from '@/i18n';

import { server } from './mocks/server';

import '@testing-library/jest-dom/vitest';

beforeAll(async () => {
  // `onUnhandledRequest: 'error'` (MSW best practice): an unmocked request fails
  // IN-PROCESS instead of falling through to the real network. Without this, the
  // default 'warn' lets module-page tests' unmocked `/api/v1/*` GETs hit
  // 127.0.0.1:3000 → ECONNREFUSED → the native-fetch client (AgDR-0052) retries
  // with backoff → under CI shard/sonar contention the event loop is choked long
  // enough that sibling tests' `waitFor` (e.g. register-page) time out. Failing
  // fast in-process keeps the loop free; any genuinely-missing handler now surfaces
  // loudly as an error rather than as flaky cross-test timeouts.
  server.listen({ onUnhandledRequest: 'error' });
  // Force-load the `common` namespace via MSW-mocked HttpBackend before any
  // test runs. Tests using sync getByRole/getByText that depend on translated
  // strings (e.g. /annuler/i) would otherwise race ahead of i18n's async load
  // and assert against translation-key fallbacks. Pairs with the
  // useSuspense=false test-mode tweak in src/i18n.ts (4e6d3dcb) and the
  // /locales/* MSW handlers (7c6230e9).
  await i18n.loadNamespaces('common');
  await i18n.changeLanguage('fr');
});
afterEach(() => {
  server.resetHandlers();
  // Unmount RTL-rendered React trees after each test (DOM leaks otherwise with
  // happy-dom + Vitest globals: RTL auto-cleanup only fires under Jest).
  cleanup();
});
afterAll(() => server.close());

// Mock localStorage for the Zustand persist middleware
// happy-dom does not provide a complete Storage implementation
const store: Record<string, string> = {};
const localStorageMock: Storage = {
  getItem: (key: string) => store[key] ?? null,
  setItem: (key: string, value: string) => {
    store[key] = value;
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    Object.keys(store).forEach((key) => delete store[key]);
  },
  get length() {
    return Object.keys(store).length;
  },
  key: (index: number) => Object.keys(store)[index] ?? null,
};
Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true });
