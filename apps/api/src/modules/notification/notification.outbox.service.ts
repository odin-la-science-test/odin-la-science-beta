import { createClient } from '@keyv/redis';
import {
  Injectable,
  Logger,
  type MessageEvent,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import { Observable } from 'rxjs';

import {
  NOTIFICATION_CREATED_EVENT,
  type NotificationCreatedEvent,
  type NotificationStreamPayload,
} from './notification.events';

type StreamClient = ReturnType<typeof createClient>;

/**
 * Durable, replayable SSE outbox for notifications (#109, AgDR-0096).
 *
 * Every notification write emits an in-process `notification.created` event;
 * this service appends the row to the recipient's Valkey stream
 * `notifications:user:{recipientId}`. The `@Sse('stream')` controller then:
 *   1. REPLAYS everything after the browser-supplied `Last-Event-ID` (events
 *      missed while the connection was down — the single most-violated SSE
 *      invariant per AgDR-0096), then
 *   2. BLOCK-reads the stream for live push.
 * The Valkey stream id is emitted as the SSE `id:` field, which the browser
 * auto-returns as `Last-Event-ID` on reconnect.
 *
 * Single-instance v1 per AgDR-0096; the same stream is the documented v2
 * multi-instance fan-out point (BullMQ worker XADD + per-instance XREAD).
 * Reuses the app-wide node-redis connection config (REDIS_HOST/PORT/PASSWORD),
 * the same `createClient` from `@keyv/redis` as CacheService / RedisHealth — no
 * new Redis client is introduced.
 */
@Injectable()
export class NotificationOutboxService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationOutboxService.name);
  private client!: StreamClient;

  /** ≈60s replay window (AgDR-0096): cap stream length, trimmed approximately
   *  (`~`) so Valkey trims on insert without an O(N) exact pass. */
  private static readonly MAXLEN = 512;
  /** Block at most this long per XREAD iteration, then loop (lets teardown win). */
  private static readonly BLOCK_MS = 30_000;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    this.client = this.makeClient();
    try {
      await this.client.connect();
    } catch (error) {
      // Fail-open (AgDR-0096): a Redis outage at boot must not crash the app —
      // SSE push degrades to the reactive TanStack-Query refresh, and node-redis
      // keeps retrying so the outbox recovers when Redis is back.
      this.logger.warn(`Notification outbox Redis connect failed at boot: ${String(error)}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.client?.quit().catch(() => undefined);
  }

  /** socket/password (not URL) — same rationale as CacheService: avoids URL
   *  parse failures on passwords with special characters. */
  private makeClient(): StreamClient {
    const host = this.config.get<string>('REDIS_HOST', 'localhost');
    const port = Number(this.config.get<number>('REDIS_PORT', 6379));
    const password = this.config.get<string>('REDIS_PASSWORD');
    const client: StreamClient = createClient({
      socket: { host, port },
      ...(password ? { password } : {}),
    });
    // node-redis throws on an unhandled 'error' event; the outbox is best-effort
    // (AgDR-0096), so log + swallow connection/reconnect errors rather than crash.
    client.on('error', (err) =>
      this.logger.warn(`Notification outbox Redis error: ${String(err)}`),
    );
    return client;
  }

  private streamKey(recipientId: bigint): string {
    return `notifications:user:${recipientId}`;
  }

  /**
   * Append a created notification to its recipient's outbox stream. Fail-open:
   * a Valkey error is logged, not thrown — a missed push must never break the
   * write that produced it (the bell still refreshes via TanStack Query).
   */
  @OnEvent(NOTIFICATION_CREATED_EVENT, { async: true })
  async onNotificationCreated(event: NotificationCreatedEvent): Promise<void> {
    try {
      await this.client.xAdd(
        this.streamKey(event.recipientId),
        '*',
        { payload: JSON.stringify(event.payload) },
        {
          TRIM: {
            strategy: 'MAXLEN',
            strategyModifier: '~',
            threshold: NotificationOutboxService.MAXLEN,
          },
        },
      );
    } catch (error) {
      this.logger.warn(
        `Notification outbox XADD failed for user ${event.recipientId}: ${String(error)}`,
      );
    }
  }

  /**
   * The SSE source for one recipient. Replays everything after `lastEventId`
   * (or from the connection point when absent), then blocks for live events.
   * Uses a DEDICATED duplicated connection — node-redis blocking reads must not
   * share the command connection — closed unconditionally on teardown.
   */
  streamFor(recipientId: bigint, lastEventId?: string): Observable<MessageEvent> {
    const key = this.streamKey(recipientId);
    return new Observable<MessageEvent>((subscriber) => {
      let stopped = false;
      // `$` = only events that arrive AFTER subscription (no replay) when the
      // browser sends no Last-Event-ID; otherwise resume strictly after it.
      let cursor = lastEventId && lastEventId.length > 0 ? lastEventId : '$';
      const reader = this.client.duplicate();

      const pump = async (): Promise<void> => {
        await reader.connect();
        while (!stopped) {
          let res: Awaited<ReturnType<StreamClient['xRead']>>;
          try {
            res = await reader.xRead(
              { key, id: cursor },
              { BLOCK: NotificationOutboxService.BLOCK_MS, COUNT: 100 },
            );
          } catch (error) {
            if (stopped) break;
            this.logger.warn(
              `Notification outbox XREAD failed for user ${recipientId}: ${String(error)}`,
            );
            break;
          }
          if (!res) {
            // BLOCK timed out with no new events — loop and block again.
            continue;
          }
          // node-redis types xRead's reply as a broad RESP union; at runtime
          // (RESP2) it is an array of { name, messages }. Narrow + drain it.
          const streams = res as unknown as readonly {
            messages: readonly { id: string; message: Record<string, string> }[];
          }[];
          const lastId = this.drainStreams(streams, (ev) => subscriber.next(ev));
          if (lastId !== null) cursor = lastId;
        }
      };

      void pump().catch((error) => {
        if (!stopped) subscriber.error(error);
      });

      return () => {
        stopped = true;
        void reader.quit().catch(() => undefined);
      };
    });
  }

  /** Emit each entry across the XREAD reply streams; returns the last seen id. */
  private drainStreams(
    streams: readonly { messages: readonly { id: string; message: Record<string, string> }[] }[],
    emit: (ev: MessageEvent) => void,
  ): string | null {
    let lastId: string | null = null;
    for (const stream of streams) {
      for (const entry of stream.messages) {
        lastId = entry.id;
        const raw = entry.message.payload;
        if (typeof raw !== 'string') continue;
        const data = JSON.parse(raw) as NotificationStreamPayload;
        emit({ id: entry.id, type: 'notification', data });
      }
    }
    return lastId;
  }
}
