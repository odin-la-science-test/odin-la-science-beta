import type { StateStorage } from 'zustand/middleware';

import { logger } from '@/lib/logger';

// ═══════════════════════════════════════════════════════════════════════════
// HISTORY TIER-B PERSISTENCE — opt-in IndexedDB StateStorage (AgDR-0197 §3.B)
//
// A minimal zero-dependency IndexedDB key/value store exposed as a Zustand
// `StateStorage`. Persistence is OPT-IN: nothing is written unless the user has
// enabled it (`enableHistoryPersistence`). Reads/writes degrade to a no-op when
// IndexedDB is unavailable (SSR, the happy-dom test env) so the store never
// throws on init. 0 new runtime dependency (IndexedDB is a platform API).
// ═══════════════════════════════════════════════════════════════════════════

const DB_NAME = 'ols-history';
const STORE_NAME = 'kv';
const ENABLED_KEY = 'ols-history-persist-enabled';

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

/** Whether the user has opted into tier-B (IndexedDB) history persistence. */
export function isHistoryPersistenceEnabled(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(ENABLED_KEY) === '1';
  } catch {
    return false;
  }
}

function setEnabledFlag(on: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (on) localStorage.setItem(ENABLED_KEY, '1');
    else localStorage.removeItem(ENABLED_KEY);
  } catch {
    /* storage disabled (private mode) — persistence simply stays off */
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const request = fn(tx.objectStore(STORE_NAME));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
    });
  } finally {
    db.close();
  }
}

async function idbGet(key: string): Promise<string | null> {
  const value = await withStore<unknown>('readonly', (s) => s.get(key));
  return typeof value === 'string' ? value : null;
}

async function idbSet(key: string, value: string): Promise<void> {
  await withStore('readwrite', (s) => s.put(value, key));
}

async function idbDelete(key: string): Promise<void> {
  await withStore('readwrite', (s) => s.delete(key));
}

/**
 * Zustand `StateStorage` for the history store. Gated on the opt-in flag: when
 * persistence is disabled (the default) reads return null and writes are no-ops,
 * so the store behaves as tier A (session-only). `removeItem` always clears so a
 * disable can wipe previously persisted state.
 */
export const historyIdbStorage: StateStorage = {
  getItem: async (name) => {
    if (!isHistoryPersistenceEnabled() || !hasIndexedDb()) return null;
    try {
      return await idbGet(name);
    } catch (err) {
      logger.warn('[History] IndexedDB read failed, falling back to session-only', err);
      return null;
    }
  },
  setItem: async (name, value) => {
    if (!isHistoryPersistenceEnabled() || !hasIndexedDb()) return;
    try {
      await idbSet(name, value);
    } catch (err) {
      logger.warn('[History] IndexedDB write failed', err);
    }
  },
  removeItem: async (name) => {
    if (!hasIndexedDb()) return;
    try {
      await idbDelete(name);
    } catch (err) {
      logger.warn('[History] IndexedDB delete failed', err);
    }
  },
};

/** Turn tier-B persistence on. The store persists itself on the next change. */
export function enableHistoryPersistence(): void {
  setEnabledFlag(true);
}

/**
 * Turn tier-B persistence off and wipe what was persisted (best-effort).
 * The in-memory log is untouched — only the durable copy is removed.
 */
export async function disableHistoryPersistence(persistKey: string): Promise<void> {
  setEnabledFlag(false);
  if (!hasIndexedDb()) return;
  try {
    await idbDelete(persistKey);
  } catch (err) {
    logger.warn('[History] IndexedDB clear-on-disable failed', err);
  }
}
