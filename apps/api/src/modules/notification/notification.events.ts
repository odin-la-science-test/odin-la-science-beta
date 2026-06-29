/**
 * In-process notification event contract (#109, AgDR-LOCAL-0013 trip-wire (i)).
 *
 * `NotificationService` emits {@link NOTIFICATION_CREATED_EVENT} on every write
 * (create / createMany). `NotificationOutboxService` listens and appends the
 * payload to the recipient's durable, replayable Valkey stream — the in-process
 * EventEmitter2 hop is the live trigger, the Valkey stream is the Last-Event-ID
 * replay outbox that AgDR-0096 makes mandatory for SSE.
 */
export const NOTIFICATION_CREATED_EVENT = 'notification.created';

/**
 * Shape pushed over SSE. Mirrors {@link NotificationDto} minus paging concerns.
 * `id` is the real DB id for single `create`; it is `0` for `createMany` rows
 * (Prisma's createMany returns only a count), in which case the client treats
 * the event purely as a refresh trigger and refetches via TanStack Query.
 */
export interface NotificationStreamPayload {
  id: number;
  type: string;
  title: string;
  message: string | null;
  read: boolean;
  actionUrl: string | null;
  metadata: string | null;
  recipientId: number;
  createdAt: string;
}

export interface NotificationCreatedEvent {
  recipientId: bigint;
  payload: NotificationStreamPayload;
}
