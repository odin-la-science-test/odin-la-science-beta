import { createClient } from '@keyv/redis';
import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type CacheClient = ReturnType<typeof createClient>;

/**
 * AgDR-0092 — selective caching with NO `@nestjs/cache-manager` abstraction.
 *
 * Thin wrapper over a direct node-redis client (reusing `createClient` from
 * `@keyv/redis`, already in the stack — same connection pattern as
 * `RedisHealthIndicator`). Values are JSON-serialized. Keys are namespaced by
 * the caller; `invalidateUser` gives explicit per-user purge (RGPD Art.17,
 * AgDR-0133) instead of the `FLUSHDB`-only invalidation a keyless abstraction
 * forces.
 */
@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private client!: CacheClient;

  /**
   * AgDR-0092 Pattern 2 single-flight stampede protection: coalesce concurrent
   * identical `getOrSet` loads so the loader runs once per key in flight, and
   * every concurrent caller shares the same in-flight promise.
   */
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    const host = this.config.get<string>('REDIS_HOST', 'localhost');
    const port = Number(this.config.get<number>('REDIS_PORT', 6379));
    const password = this.config.get<string>('REDIS_PASSWORD');
    // socket/password (not URL) — avoids URL-parsing failures on passwords
    // with special characters (same rationale as RedisHealthIndicator).
    this.client = createClient({
      socket: { host, port },
      ...(password ? { password } : {}),
    });
    await this.client.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.quit().catch(() => undefined);
  }

  /**
   * Get and JSON-deserialize a cached value, or undefined if absent.
   *
   * AgDR-0092 Pattern 2 fail-open: a Valkey error (connection refused, timeout)
   * is logged and treated as a cache miss so the request falls through to the
   * source of truth rather than failing.
   */
  async get<T>(key: string): Promise<T | undefined> {
    let raw: string | null;
    try {
      raw = await this.client.get(key);
    } catch (error) {
      this.logger.warn(`Cache get failed for "${key}", treating as miss: ${String(error)}`);
      return undefined;
    }
    if (raw == null) return undefined;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as T;
    }
  }

  /**
   * JSON-serialize and store a value, with an optional TTL in milliseconds.
   *
   * AgDR-0092 Pattern 2 fail-open: a Valkey error on write is logged and
   * swallowed — a failed cache write must not break the request that produced
   * the value.
   */
  async set(key: string, value: unknown, ttlMs?: number): Promise<void> {
    const raw = JSON.stringify(value);
    try {
      if (ttlMs && ttlMs > 0) {
        await this.client.set(key, raw, { PX: ttlMs });
      } else {
        await this.client.set(key, raw);
      }
    } catch (error) {
      this.logger.warn(`Cache set failed for "${key}": ${String(error)}`);
    }
  }

  /**
   * Cache-aside read-through with single-flight stampede protection
   * (AgDR-0092 Pattern 2). Returns the cached value if present; otherwise runs
   * `loader` exactly once per key even under concurrent identical requests
   * (the in-flight promise is shared), caches the result, and returns it.
   *
   * Fail-open: cache get/set errors degrade to running `loader` (already
   * handled by `get`/`set`); a `loader` rejection is propagated to all sharers
   * and the in-flight entry is cleared so a later call can retry.
   */
  async getOrSet<T>(key: string, loader: () => Promise<T>, ttlMs?: number): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== undefined) return cached;

    const existing = this.inFlight.get(key);
    if (existing) return existing as Promise<T>;

    const load = (async () => {
      const value = await loader();
      await this.set(key, value, ttlMs);
      return value;
    })();
    this.inFlight.set(key, load);
    try {
      return await load;
    } finally {
      this.inFlight.delete(key);
    }
  }

  /** Delete a single key. */
  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  /**
   * Purge every cache entry whose key starts with `prefix`. Used to invalidate a
   * family of related keys in one call — e.g. a per-(org,user) list cached under
   * several `…:col:<id>` variants (active-collection-scoped catalog lists), where
   * a single-key `del` of the `:col:all` entry would leave the per-collection
   * entries stale.
   *
   * Same SCAN + UNLINK discipline as `invalidateUser` (AgDR-0092 Pattern 2):
   * SCAN is cursored/non-blocking so it never freezes the single-threaded Valkey
   * event loop, and UNLINK reclaims memory asynchronously. The caller passes the
   * literal prefix; the `*` glob is appended here.
   */
  async deleteByPrefix(prefix: string): Promise<void> {
    const matches: string[] = [];
    for await (const key of this.client.scanIterator({
      MATCH: `${prefix}*`,
      COUNT: 100,
    })) {
      if (Array.isArray(key)) {
        matches.push(...key);
      } else {
        matches.push(key);
      }
    }
    if (matches.length > 0) {
      await this.client.unlink(matches);
    }
  }

  /**
   * RGPD Art.17 (AgDR-0133): purge every cache entry for a user. Callers must
   * namespace user-scoped keys as `user:${userId}:...`.
   *
   * AgDR-0092 Pattern 2 prescribes SCAN + UNLINK (not KEYS): SCAN is a cursored,
   * non-blocking iteration so it never freezes the single-threaded Valkey event
   * loop (shared with sessions, BullMQ, throttler counters), and UNLINK reclaims
   * memory asynchronously. Keys are collected then unlinked in a batch.
   */
  async invalidateUser(userId: bigint | number | string): Promise<void> {
    const matches: string[] = [];
    for await (const key of this.client.scanIterator({
      MATCH: `user:${userId}:*`,
      COUNT: 100,
    })) {
      if (Array.isArray(key)) {
        matches.push(...key);
      } else {
        matches.push(key);
      }
    }
    if (matches.length > 0) {
      await this.client.unlink(matches);
    }
  }
}
