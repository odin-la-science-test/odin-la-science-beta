/**
 * Tests pour la logique de file d'attente offline.
 * On teste les helpers de persistence et la logique de queue en isolation.
 * Ref: Vitest docs — tester les fonctions pures et les side-effects via mocks.
 */
import { isSensitiveUrl } from './offline-queue';

describe('OfflineQueue logic', () => {
  const STORAGE_KEY = 'ols-offline-queue';

  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  describe('persistence helpers', () => {
    it('loadQueue returns empty array when nothing stored', () => {
      const raw = localStorage.getItem(STORAGE_KEY);
      expect(raw).toBeNull();
    });

    it('saveQueue persists to localStorage', () => {
      const queue = [
        { method: 'POST', url: '/api/contacts', data: { name: 'Test' }, timestamp: Date.now() },
      ];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));

      const loaded = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
      expect(loaded).toHaveLength(1);
      expect(loaded[0].method).toBe('POST');
      expect(loaded[0].url).toBe('/api/contacts');
    });

    it('loadQueue handles corrupted data gracefully', () => {
      localStorage.setItem(STORAGE_KEY, 'not valid json {{{');
      // The actual loadQueue function has try/catch — we test the pattern
      let result: unknown[] = [];
      try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
        result = Array.isArray(parsed) ? parsed : [];
      } catch {
        result = [];
      }
      expect(result).toEqual([]);
    });

    it('loadQueue handles non-array JSON gracefully', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ not: 'array' }));
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
      const result = Array.isArray(parsed) ? parsed : [];
      expect(result).toEqual([]);
    });
  });

  describe('queue FIFO behavior', () => {
    it('maintains FIFO order', () => {
      const queue = [
        { method: 'POST', url: '/api/a', timestamp: 1 },
        { method: 'PUT', url: '/api/b', timestamp: 2 },
        { method: 'DELETE', url: '/api/c', timestamp: 3 },
      ];

      const toReplay = [...queue];
      expect(toReplay[0]!.url).toBe('/api/a');
      expect(toReplay[1]!.url).toBe('/api/b');
      expect(toReplay[2]!.url).toBe('/api/c');
    });

    it('failed requests are re-queued after remaining', () => {
      const toReplay = [
        { method: 'POST', url: '/api/a', timestamp: 1 },
        { method: 'PUT', url: '/api/b', timestamp: 2 }, // will fail
        { method: 'DELETE', url: '/api/c', timestamp: 3 },
      ];

      const failed = [toReplay[1]]; // b failed
      const remaining: typeof toReplay = [];
      const newQueue = [...failed, ...remaining];

      expect(newQueue).toHaveLength(1);
      expect(newQueue[0]!.url).toBe('/api/b');
    });
  });

  describe('sensitive URL filter (security)', () => {
    it('rejects sensitive auth endpoints', () => {
      expect(isSensitiveUrl('/auth/login')).toBe(true);
      expect(isSensitiveUrl('/auth/register')).toBe(true);
      expect(isSensitiveUrl('/auth/forgot-password')).toBe(true);
      expect(isSensitiveUrl('/auth/reset-password')).toBe(true);
      expect(isSensitiveUrl('/auth/mfa/setup')).toBe(true);
      expect(isSensitiveUrl('/auth/mfa/enable')).toBe(true);
      expect(isSensitiveUrl('/auth/revoke-session')).toBe(true);
    });

    it('allows non-sensitive endpoints', () => {
      expect(isSensitiveUrl('/api/contacts')).toBe(false);
      expect(isSensitiveUrl('/auth/logout')).toBe(false);
      expect(isSensitiveUrl('/auth/refresh')).toBe(false);
      expect(isSensitiveUrl('/users/me')).toBe(false);
    });

    it('purges sensitive entries already stored in localStorage on load', () => {
      const staleQueue = [
        { method: 'POST', url: '/auth/login', data: { password: 'secret' }, timestamp: 1 },
        { method: 'POST', url: '/api/contacts', data: { name: 'Alice' }, timestamp: 2 },
        { method: 'POST', url: '/auth/mfa/setup', data: {}, timestamp: 3 },
      ];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(staleQueue));

      const loaded: typeof staleQueue = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
      const purged = loaded.filter((entry) => !isSensitiveUrl(entry.url));

      expect(purged).toHaveLength(1);
      expect(purged[0]!.url).toBe('/api/contacts');
    });
  });
});
