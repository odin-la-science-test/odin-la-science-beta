import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { SupportTicket, TicketMessage } from '@prisma/client';
import { Prisma, TicketCategory, TicketPriority, TicketStatus } from '@prisma/client';

import { coerceEnum } from '../../common/coerce-enum';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { CreateTicketMessageDto } from './dto/create-ticket-message.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';

// Ticket reads carry their messages so the DTO can embed the conversation.
const ticketInclude = {
  messages: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.SupportTicketInclude;

type TicketWithMessages = Prisma.SupportTicketGetPayload<{
  include: typeof ticketInclude;
}>;

// SupportTicket/TicketMessage hold only owner/author *ids* (no relation), so the
// display name/email are resolved by a batched user lookup and attached here.
export interface EnrichedMessage extends TicketMessage {
  authorName: string;
}

export interface EnrichedTicket extends SupportTicket {
  ownerName: string;
  ownerEmail: string;
  messages: EnrichedMessage[];
}

export interface TicketStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
}

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Enrichment (owner + message-author names) ────────────────────────────

  private async enrich(tickets: TicketWithMessages[]): Promise<EnrichedTicket[]> {
    const userIds = new Set<string>();
    for (const t of tickets) {
      userIds.add(t.ownerId.toString());
      for (const m of t.messages) userIds.add(m.authorId.toString());
    }
    const users = await this.prisma.user.findMany({
      where: { id: { in: [...userIds].map((id) => BigInt(id)) } },
      select: { id: true, firstName: true, lastName: true, email: true },
    });
    const userMap = new Map(users.map((u) => [u.id.toString(), u]));
    const nameOf = (id: bigint): string => {
      const u = userMap.get(id.toString());
      return u ? `${u.firstName} ${u.lastName}` : '';
    };

    return tickets.map((t) => ({
      ...t,
      ownerName: nameOf(t.ownerId),
      ownerEmail: userMap.get(t.ownerId.toString())?.email ?? '',
      messages: t.messages.map((m) => ({
        ...m,
        authorName: nameOf(m.authorId),
      })),
    }));
  }

  private async enrichOne(ticket: TicketWithMessages): Promise<EnrichedTicket> {
    const [enriched] = await this.enrich([ticket]);
    return enriched!;
  }

  private async enrichMessage(msg: TicketMessage): Promise<EnrichedMessage> {
    const u = await this.prisma.user.findUnique({
      where: { id: msg.authorId },
      select: { firstName: true, lastName: true },
    });
    return { ...msg, authorName: u ? `${u.firstName} ${u.lastName}` : '' };
  }

  // ── User-scoped reads/writes ──────────────────────────────────────────────

  async findAllByOwner(ownerId: bigint): Promise<EnrichedTicket[]> {
    const tickets = await this.prisma.supportTicket.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: ticketInclude,
    });
    return this.enrich(tickets);
  }

  async findPagedByOwner(
    ownerId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: EnrichedTicket[]; totalElements: number }> {
    const where: Prisma.SupportTicketWhereInput = { ownerId, deletedAt: null };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.supportTicket.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: ticketInclude,
      }),
      this.prisma.supportTicket.count({ where }),
    ]);
    return { content: await this.enrich(content), totalElements };
  }

  async search(ownerId: bigint, query: string): Promise<EnrichedTicket[]> {
    const tickets = await this.prisma.supportTicket.findMany({
      where: {
        ownerId,
        deletedAt: null,
        subject: { contains: query, mode: 'insensitive' },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: ticketInclude,
    });
    return this.enrich(tickets);
  }

  async findById(id: bigint, ownerId: bigint): Promise<EnrichedTicket> {
    const entry = await this.prisma.supportTicket.findFirst({
      where: { id, ownerId, deletedAt: null },
      include: ticketInclude,
    });
    if (!entry) {
      throw new NotFoundException(`Ticket ${id} not found`);
    }
    return this.enrichOne(entry);
  }

  async create(dto: CreateTicketDto, ownerId: bigint): Promise<EnrichedTicket> {
    const ticket = await this.prisma.supportTicket.create({
      data: {
        subject: dto.subject,
        description: dto.description ?? null,
        category: coerceEnum(TicketCategory, dto.category),
        priority: coerceEnum(TicketPriority, dto.priority) ?? TicketPriority.MEDIUM,
        status: TicketStatus.OPEN,
        ownerId,
      },
      include: ticketInclude,
    });
    return this.enrichOne(ticket);
  }

  async update(id: bigint, dto: UpdateTicketDto, ownerId: bigint): Promise<EnrichedTicket> {
    await this.findById(id, ownerId);
    const ticket = await this.prisma.supportTicket.update({
      where: { id },
      data: {
        subject: dto.subject,
        description: dto.description,
        category: coerceEnum(TicketCategory, dto.category),
        priority: coerceEnum(TicketPriority, dto.priority),
      },
      include: ticketInclude,
    });
    return this.enrichOne(ticket);
  }

  async updateStatus(id: bigint, status: string, ownerId: bigint): Promise<EnrichedTicket> {
    await this.findById(id, ownerId);
    const ticket = await this.prisma.supportTicket.update({
      where: { id },
      data: { status: coerceEnum(TicketStatus, status) },
      include: ticketInclude,
    });
    return this.enrichOne(ticket);
  }

  async delete(id: bigint, ownerId: bigint): Promise<void> {
    await this.findById(id, ownerId);
    await this.prisma.supportTicket.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  /** Undo a soft-delete: clear the tombstone (AgDR-0197 restore). */
  async restore(id: bigint, ownerId: bigint): Promise<EnrichedTicket> {
    const entry = await this.prisma.supportTicket.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Ticket ${id} not found`);
    }
    await this.prisma.supportTicket.update({ where: { id }, data: { deletedAt: null } });
    return this.findById(id, ownerId);
  }

  // ── Admin methods ─────────────────────────────

  async findAllAdmin(): Promise<EnrichedTicket[]> {
    const tickets = await this.prisma.supportTicket.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: ticketInclude,
    });
    return this.enrich(tickets);
  }

  async getStats(): Promise<TicketStats> {
    const tickets = await this.prisma.supportTicket.findMany({
      where: { deletedAt: null },
      select: { status: true },
    });
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === 'OPEN').length,
      inProgress: tickets.filter((t) => t.status === 'IN_PROGRESS').length,
      resolved: tickets.filter((t) => t.status === 'RESOLVED').length,
      closed: tickets.filter((t) => t.status === 'CLOSED').length,
    };
  }

  private async findByIdAdmin(id: bigint): Promise<TicketWithMessages> {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id, deletedAt: null },
      include: ticketInclude,
    });
    if (!ticket) throw new NotFoundException(`Ticket ${id} not found`);
    return ticket;
  }

  async updateStatusAdmin(id: bigint, status: string): Promise<EnrichedTicket> {
    await this.findByIdAdmin(id);
    const ticket = await this.prisma.supportTicket.update({
      where: { id },
      data: { status: coerceEnum(TicketStatus, status) },
      include: ticketInclude,
    });
    return this.enrichOne(ticket);
  }

  async updatePriorityAdmin(id: bigint, priority: string): Promise<EnrichedTicket> {
    await this.findByIdAdmin(id);
    const ticket = await this.prisma.supportTicket.update({
      where: { id },
      data: { priority: coerceEnum(TicketPriority, priority) },
      include: ticketInclude,
    });
    return this.enrichOne(ticket);
  }

  async createAdminMessage(
    ticketId: bigint,
    dto: CreateTicketMessageDto,
    authorId: bigint,
  ): Promise<EnrichedMessage> {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, deletedAt: null },
    });
    if (!ticket) throw new NotFoundException(`Ticket ${ticketId} not found`);
    const message = await this.prisma.ticketMessage.create({
      data: { ticketId, authorId, content: dto.content, isFromSupport: true },
    });
    return this.enrichMessage(message);
  }

  // ── Messages ─────────────────────────────────

  async getMessages(ticketId: bigint, ownerId: bigint): Promise<EnrichedMessage[]> {
    await this.findById(ticketId, ownerId);
    const messages = await this.prisma.ticketMessage.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'asc' },
    });
    return Promise.all(messages.map((m) => this.enrichMessage(m)));
  }

  async createMessage(
    ticketId: bigint,
    dto: CreateTicketMessageDto,
    authorId: bigint,
    isFromSupport: boolean,
  ): Promise<EnrichedMessage> {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, deletedAt: null },
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }
    if (!isFromSupport && ticket.ownerId !== authorId) {
      throw new ForbiddenException('Access to this ticket is forbidden');
    }
    const message = await this.prisma.ticketMessage.create({
      data: {
        ticketId,
        authorId,
        content: dto.content,
        isFromSupport,
      },
    });
    return this.enrichMessage(message);
  }
}
