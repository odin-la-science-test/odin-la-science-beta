import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  disableHistoryPersistence,
  enableHistoryPersistence,
  historyIdbStorage,
  isHistoryPersistenceEnabled,
} from './idb-storage';

// AgDR-0197 §3.B: tier-B persistence is OPT-IN. These tests pin the gating
// guarantee (the load-bearing contract) without requiring a real IndexedDB:
// while disabled, reads return null and writes are no-ops.
const KEY = 'ols-history';

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe('history persistence opt-in gating', () => {
  it('is disabled by default', () => {
    expect(isHistoryPersistenceEnabled()).toBe(false);
  });

  it('enable then disable flips the flag', async () => {
    enableHistoryPersistence();
    expect(isHistoryPersistenceEnabled()).toBe(true);
    await disableHistoryPersistence(KEY);
    expect(isHistoryPersistenceEnabled()).toBe(false);
  });

  it('reads null and ignores writes while disabled (session-only behaviour)', async () => {
    await expect(historyIdbStorage.getItem(KEY)).resolves.toBeNull();
    await expect(historyIdbStorage.setItem(KEY, '{"scopes":{}}')).resolves.toBeUndefined();
    // still nothing readable — the write was a no-op
    await expect(historyIdbStorage.getItem(KEY)).resolves.toBeNull();
  });
});
