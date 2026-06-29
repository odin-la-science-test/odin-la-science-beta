import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { Notification } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import {
  NOTIFICATION_CREATED_EVENT,
  type NotificationCreatedEvent,
  type NotificationStreamPayload,
} from './notification.events';

/**
 * The shape of a notification to emit. `title` is an English fallback for any
 * surface that renders without resolving i18n; the client localizes from
 * `type` + `metadata` in the recipient's own language. (#626)
 */
export interface NotificationInput {
  type: string;
  title: string;
  message?: string | null;
  metadata?: Record<string, unknown> | string | null;
  actionUrl?: string | null;
}

@Injectable()
export class NotificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  /**
   * Emit the in-process `notification.created` trigger (#109). The outbox
   * service appends it to the recipient's replayable Valkey stream, and the
   * @Sse('stream') endpoint pushes it live + replays it across reconnects
   * (AgDR-0096). Fire-and-forget: emitting the live-push trigger must never
   * fail the DB write that produced the notification.
   */
  private emitCreated(recipientId: bigint, payload: NotificationStreamPayload): void {
    const event: NotificationCreatedEvent = { recipientId, payload };
    this.events.emit(NOTIFICATION_CREATED_EVENT, event);
  }

  /**
   * The single canonical writer of the Notification table (#626). Every domain
   * emitter routes through here (and {@link createMany}) rather than touching
   * Prisma directly, so notification creation has one chokepoint — the
   * prerequisite for the durable replayable SSE outbox (#109, AgDR-LOCAL-0013).
   */
  async create(recipientId: bigint, input: NotificationInput): Promise<Notification> {
    const created = await this.prisma.notification.create({
      data: { recipientId, ...this.toData(input) },
    });
    this.emitCreated(recipientId, this.toStreamPayload(created));
    return created;
  }

  /** Fan a single event out to many recipients in one write. Returns the count. */
  async createMany(recipientIds: bigint[], input: NotificationInput): Promise<number> {
    if (recipientIds.length === 0) {
      return 0;
    }
    const data = this.toData(input);
    const result = await this.prisma.notification.createMany({
      data: recipientIds.map((recipientId) => ({ recipientId, ...data })),
    });
    // createMany returns only a count, so the persisted ids are unknown here.
    // Push one event per recipient with id:0 — the client treats it as a
    // refresh trigger and refetches the real rows via TanStack Query (#109).
    const createdAt = new Date().toISOString();
    for (const recipientId of recipientIds) {
      this.emitCreated(recipientId, {
        id: 0,
        type: data.type,
        title: data.title,
        message: data.message,
        read: false,
        actionUrl: data.actionUrl,
        metadata: data.metadata,
        recipientId: Number(recipientId),
        createdAt,
      });
    }
    return result.count;
  }

  private toStreamPayload(entry: Notification): NotificationStreamPayload {
    return {
      id: Number(entry.id),
      type: entry.type,
      title: entry.title,
      message: entry.message,
      read: entry.read,
      actionUrl: entry.actionUrl,
      metadata: entry.metadata,
      recipientId: Number(entry.recipientId),
      createdAt: entry.createdAt.toISOString(),
    };
  }

  private serializeMetadata(metadata: NotificationInput['metadata']): string | null {
    if (metadata == null) {
      return null;
    }
    return typeof metadata === 'string' ? metadata : JSON.stringify(metadata);
  }

  private toData(input: NotificationInput): {
    type: string;
    title: string;
    message: string | null;
    metadata: string | null;
    actionUrl: string | null;
  } {
    return {
      type: input.type,
      title: input.title,
      message: input.message ?? null,
      metadata: this.serializeMetadata(input.metadata),
      actionUrl: input.actionUrl ?? null,
    };
  }

  async findByRecipient(
    recipientId: bigint,
    page = 0,
    size = 20,
  ): Promise<{ content: Notification[]; totalElements: number }> {
    const cappedSize = Math.min(size, 100);
    const where = { recipientId };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * cappedSize,
        take: cappedSize,
      }),
      this.prisma.notification.count({ where }),
    ]);
    return { content, totalElements };
  }

  async countUnread(recipientId: bigint): Promise<number> {
    return this.prisma.notification.count({
      where: { recipientId, read: false },
    });
  }

  async markAsRead(id: bigint, recipientId: bigint): Promise<Notification> {
    const entry = await this.prisma.notification.findFirst({
      where: { id, recipientId },
    });
    if (!entry) {
      throw new NotFoundException(`Notification ${id} not found`);
    }
    return this.prisma.notification.update({
      where: { id },
      data: { read: true },
    });
  }

  async markAllAsRead(recipientId: bigint): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { recipientId, read: false },
      data: { read: true },
    });
  }

  async delete(id: bigint, recipientId: bigint): Promise<void> {
    const entry = await this.prisma.notification.findFirst({
      where: { id, recipientId },
    });
    if (!entry) {
      throw new NotFoundException(`Notification ${id} not found`);
    }
    await this.prisma.notification.delete({ where: { id } });
  }
}
