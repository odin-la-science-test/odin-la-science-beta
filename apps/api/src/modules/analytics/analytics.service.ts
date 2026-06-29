import { Injectable } from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * A product-analytics domain event — AgDR-0149.
 *
 * Emitted through the transactional outbox: pass the surrounding `tx` so the
 * event is written in the same transaction as the domain mutation it describes,
 * guaranteeing the event is consistent with (and replayable against) that
 * mutation. Omit `tx` for events with no enclosing transaction.
 */
export interface DomainEvent<TPayload extends object = Record<string, unknown>> {
  /** Dotted event name, e.g. `user.registered`, `course.published`. */
  name: string;
  /** The user who triggered the event; null/undefined for system events. */
  actorId?: bigint | null;
  /** Arbitrary structured properties for analysis in Metabase. */
  payload?: TPayload;
  /** Event time; defaults to `now()`. */
  occurredAt?: Date;
  /** Enclosing transaction client for the outbox guarantee (optional). */
  tx?: Prisma.TransactionClient;
}

/**
 * AgDR-0149 — writes product-analytics domain events to the append-only
 * `event_log` table that Metabase reads directly. App code emits typed events
 * through this service rather than writing to `event_log` itself, which keeps
 * the schema honest and the BI queries portable. No third-party analytics JS.
 */
@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async emit(event: DomainEvent): Promise<void> {
    const client: Prisma.TransactionClient = event.tx ?? this.prisma;
    await client.eventLog.create({
      data: {
        name: event.name,
        actorId: event.actorId ?? null,
        payload: (event.payload ?? {}) as Prisma.InputJsonValue,
        occurredAt: event.occurredAt ?? new Date(),
      },
    });
  }
}
