import api from '@/api/http';
import { logger } from '@/lib/logger';

// ═══════════════════════════════════════════════════════════════════════════
// OFFLINE QUEUE — Queue mutations when offline, replay when back online
//
// Infrastructure for offline-first mutation support.
// Does NOT intercept Axios calls automatically — consumers enqueue manually.
// Queued requests are persisted in localStorage and replayed in order.
//
// SECURITY: Requests matching SENSITIVE_URL_PREFIXES are never persisted to
// localStorage. If such a request is attempted offline, enqueue() returns
// false and the caller should surface an error to the user instead.
// Any stale sensitive entries already in the queue are purged on startup.
// ═══════════════════════════════════════════════════════════════════════════

const STORAGE_KEY = 'ols-offline-queue';
const log = logger.tagged('OfflineQueue');

/**
 * URL prefixes whose payloads must never be persisted (passwords, tokens, MFA codes).
 * Matched against the full URL string via String.startsWith().
 *
 * Exported so the test suite asserts against the real deny-list (a copy in the
 * test would let a newly-added sensitive endpoint silently pass).
 */
export const SENSITIVE_URL_PREFIXES = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/mfa',
  '/auth/revoke-session',
] as const;

export function isSensitiveUrl(url: string): boolean {
  return SENSITIVE_URL_PREFIXES.some((prefix) => url.startsWith(prefix));
}

// ─── Types ───

interface QueuedRequest {
  method: string;
  url: string;
  data?: unknown;
  timestamp: number;
}

type OnlineListener = (isOnline: boolean) => void;

// ─── Persistence helpers ───

function loadQueue(): QueuedRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as QueuedRequest[];
  } catch {
    log.warn('Failed to load offline queue from localStorage');
    return [];
  }
}

function saveQueue(queue: QueuedRequest[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
    log.warn('Failed to save offline queue to localStorage');
  }
}

// ─── Singleton ───

class OfflineQueue {
  private _isOnline: boolean;
  private _queue: QueuedRequest[];
  private _listeners = new Set<OnlineListener>();
  private _flushing = false;

  constructor() {
    this._isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    this._queue = this._purgeSensitive(loadQueue());

    if (typeof window !== 'undefined') {
      window.addEventListener('online', this._handleOnline);
      window.addEventListener('offline', this._handleOffline);
    }
  }

  // ─── Public API ───

  get isOnline(): boolean {
    return this._isOnline;
  }

  get pendingCount(): number {
    return this._queue.length;
  }

  /**
   * Enqueue a mutation request. If online, it is NOT queued — caller should
   * execute it directly. Only call enqueue() when you know the device is offline
   * or want to defer the request.
   *
   * Returns false if the request targets a sensitive endpoint (auth/password/MFA)
   * and was therefore rejected. The caller must surface an error to the user in
   * that case — credentials must never be persisted to localStorage.
   */
  enqueue(request: { method: string; url: string; data?: unknown }): boolean {
    if (isSensitiveUrl(request.url)) {
      log.warn(`Rejected offline enqueue for sensitive endpoint: ${request.method} ${request.url}`);
      return false;
    }

    const entry: QueuedRequest = {
      method: request.method,
      url: request.url,
      data: request.data,
      timestamp: Date.now(),
    };
    this._queue.push(entry);
    saveQueue(this._queue);
    log.info(`Enqueued ${request.method} ${request.url} (${this._queue.length} pending)`);
    this._notifyListeners();
    return true;
  }

  /**
   * Replay all queued requests in FIFO order.
   * Failed requests are re-queued for next flush.
   */
  async flush(): Promise<void> {
    if (this._flushing) return;
    if (this._queue.length === 0) return;
    if (!this._isOnline) {
      log.info('Flush skipped — still offline');
      return;
    }

    this._flushing = true;
    const toReplay = [...this._queue];
    this._queue = [];
    saveQueue(this._queue);

    log.info(`Flushing ${toReplay.length} queued requests`);

    const failed: QueuedRequest[] = [];

    for (const req of toReplay) {
      try {
        await api.request({
          method: req.method,
          url: req.url,
          data: req.data,
        });
        log.debug(`Replayed ${req.method} ${req.url}`);
      } catch (err) {
        log.warn(`Failed to replay ${req.method} ${req.url}`, err);
        failed.push(req);
      }
    }

    if (failed.length > 0) {
      this._queue = [...failed, ...this._queue];
      saveQueue(this._queue);
      log.info(`${failed.length} requests re-queued after flush failure`);
    }

    this._flushing = false;
    this._notifyListeners();
  }

  /**
   * Subscribe to online status changes.
   * Returns an unsubscribe function.
   */
  subscribe(listener: OnlineListener): () => void {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  /**
   * Get a snapshot of the current online state (for useSyncExternalStore).
   */
  getSnapshot = (): boolean => {
    return this._isOnline;
  };

  /**
   * Get the current pending count (for useSyncExternalStore).
   */
  getPendingSnapshot = (): number => {
    return this._queue.length;
  };

  // ─── Private ───

  /**
   * Remove any entries with sensitive URLs that may have been persisted by an
   * older version of the queue before this filter was introduced.
   */
  private _purgeSensitive(queue: QueuedRequest[]): QueuedRequest[] {
    const purged = queue.filter((entry) => !isSensitiveUrl(entry.url));
    if (purged.length !== queue.length) {
      log.warn(
        `Purged ${queue.length - purged.length} sensitive entr(ies) from stored offline queue`,
      );
      saveQueue(purged);
    }
    return purged;
  }

  private _handleOnline = (): void => {
    this._isOnline = true;
    log.info('Back online');
    this._notifyListeners();
    void this.flush();
  };

  private _handleOffline = (): void => {
    this._isOnline = false;
    log.info('Gone offline');
    this._notifyListeners();
  };

  private _notifyListeners(): void {
    for (const listener of this._listeners) {
      listener(this._isOnline);
    }
  }
}

export const offlineQueue = new OfflineQueue();
