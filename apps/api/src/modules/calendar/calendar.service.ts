import { Injectable, NotFoundException } from '@nestjs/common';
import type { CalendarEvent, Prisma } from '@prisma/client';
import { EventColor, RecurrenceType } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { coerceEnum } from '../../common/coerce-enum';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCalendarEventDto } from './dto/create-calendar-event.dto';
import { UpdateCalendarEventDto } from './dto/update-calendar-event.dto';

@Injectable()
export class CalendarService extends BaseCollectionService {
  protected readonly entityType = 'calendar';
  // Personal module (AgDR-LOCAL-0038): the model is owner-scoped, not org-owned,
  // so the base bulk operations scope by `ownerId`.
  protected readonly orgField = 'ownerId';
  protected get delegate(): CollectionDelegate {
    return this.prisma.calendarEvent;
  }

  constructor(
    private readonly prisma: PrismaService,
    audit: AuditService,
  ) {
    super(audit);
  }

  async findAllByOwner(ownerId: bigint): Promise<CalendarEvent[]> {
    return this.prisma.calendarEvent.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { startAt: 'asc' },
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: CalendarEvent[]; totalElements: number }> {
    const where: Prisma.CalendarEventWhereInput = { ownerId, deletedAt: null };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.calendarEvent.findMany({
        where,
        orderBy: { startAt: 'asc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.calendarEvent.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint): Promise<CalendarEvent> {
    const entry = await this.prisma.calendarEvent.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`CalendarEvent ${id} not found`);
    }
    return entry;
  }

  async findByRange(ownerId: bigint, start: Date, end: Date): Promise<CalendarEvent[]> {
    // Interval overlap: an event intersects the window when it starts on or
    // before the window end AND ends on or after the window start. An event
    // with no `endAt` is an instant at `startAt`, so it must fall inside the
    // window. The previous `startAt >= start AND endAt <= end` form silently
    // dropped any event straddling a window boundary (e.g. a multi-day meeting
    // starting in the prior month would never render in the current month).
    return this.prisma.calendarEvent.findMany({
      where: {
        ownerId,
        deletedAt: null,
        startAt: { lte: end },
        OR: [{ endAt: { gte: start } }, { endAt: null, startAt: { gte: start } }],
      },
      orderBy: { startAt: 'asc' },
    });
  }

  async create(dto: CreateCalendarEventDto, ownerId: bigint): Promise<CalendarEvent> {
    const created = await this.prisma.calendarEvent.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        startAt: new Date(dto.startAt),
        endAt: dto.endAt ? new Date(dto.endAt) : null,
        allDay: dto.allDay ?? false,
        location: dto.location ?? null,
        color: coerceEnum(EventColor, dto.color) ?? EventColor.BLUE,
        recurrence: coerceEnum(RecurrenceType, dto.recurrence) ?? RecurrenceType.NONE,
        ownerId,
      },
    });
    await this.recordActivity('create', ownerId, String(created.id));
    return created;
  }

  async update(id: bigint, dto: UpdateCalendarEventDto, ownerId: bigint): Promise<CalendarEvent> {
    await this.findById(id, ownerId);
    const updated = await this.prisma.calendarEvent.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        startAt: dto.startAt ? new Date(dto.startAt) : undefined,
        endAt: dto.endAt ? new Date(dto.endAt) : undefined,
        allDay: dto.allDay,
        location: dto.location,
        color: coerceEnum(EventColor, dto.color),
        recurrence: coerceEnum(RecurrenceType, dto.recurrence),
      },
    });
    await this.recordActivity('update', ownerId, String(id));
    return updated;
  }

  async delete(id: bigint, ownerId: bigint): Promise<void> {
    await this.findById(id, ownerId);
    await this.prisma.calendarEvent.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', ownerId, String(id));
  }

  async restore(id: bigint, ownerId: bigint): Promise<CalendarEvent> {
    const entry = await this.prisma.calendarEvent.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`CalendarEvent ${id} not found`);
    }
    const restored = await this.prisma.calendarEvent.update({
      where: { id },
      data: { deletedAt: null },
    });
    await this.recordActivity('restore', ownerId, String(id));
    return restored;
  }

  async search(ownerId: bigint, query: string): Promise<CalendarEvent[]> {
    const where = this.buildSearchWhere(ownerId, query);
    return this.prisma.calendarEvent.findMany({
      where,
      orderBy: { startAt: 'asc' },
    });
  }

  async searchPaged(
    ownerId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: CalendarEvent[]; totalElements: number }> {
    const where = this.buildSearchWhere(ownerId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.calendarEvent.findMany({
        where,
        orderBy: { startAt: 'asc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.calendarEvent.count({ where }),
    ]);
    return { content, totalElements };
  }

  private buildSearchWhere(ownerId: bigint, query: string): Prisma.CalendarEventWhereInput {
    return {
      ownerId,
      deletedAt: null,
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { location: { contains: query, mode: 'insensitive' } },
      ],
    };
  }
}
