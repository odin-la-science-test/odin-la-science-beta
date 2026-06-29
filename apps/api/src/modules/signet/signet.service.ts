import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, SignetItem } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { CreateSignetDto, CreateSignetItemDto, UpdateSignetDto } from './dto/create-signet.dto';

// All read/write methods load the items relation, so the DTO can embed them.
type SignetWithItems = Prisma.SignetGetPayload<{ include: { items: true } }>;

@Injectable()
export class SignetService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllByOwner(ownerId: bigint): Promise<SignetWithItems[]> {
    return this.prisma.signet.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: { items: { where: { deletedAt: null } } },
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: SignetWithItems[]; totalElements: number }> {
    const where: Prisma.SignetWhereInput = { ownerId, deletedAt: null };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.signet.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: { items: { where: { deletedAt: null } } },
      }),
      this.prisma.signet.count({ where }),
    ]);
    return { content, totalElements };
  }

  async search(ownerId: bigint, query: string): Promise<SignetWithItems[]> {
    return this.prisma.signet.findMany({
      where: {
        ownerId,
        deletedAt: null,
        name: { contains: query, mode: 'insensitive' },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { items: { where: { deletedAt: null } } },
    });
  }

  async findById(id: bigint, ownerId: bigint): Promise<SignetWithItems> {
    const entry = await this.prisma.signet.findFirst({
      where: { id, ownerId, deletedAt: null },
      include: { items: { where: { deletedAt: null } } },
    });
    if (!entry) {
      throw new NotFoundException(`Signet ${id} not found`);
    }
    return entry;
  }

  async create(dto: CreateSignetDto, ownerId: bigint): Promise<SignetWithItems> {
    return this.prisma.signet.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        ownerId,
      },
      include: { items: { where: { deletedAt: null } } },
    });
  }

  async update(id: bigint, dto: UpdateSignetDto, ownerId: bigint): Promise<SignetWithItems> {
    await this.findById(id, ownerId);
    return this.prisma.signet.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
      },
      include: { items: { where: { deletedAt: null } } },
    });
  }

  async delete(id: bigint, ownerId: bigint): Promise<void> {
    await this.findById(id, ownerId);
    await this.prisma.signet.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: bigint, ownerId: bigint): Promise<SignetWithItems> {
    const entry = await this.prisma.signet.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Signet ${id} not found`);
    }
    return this.prisma.signet.update({
      where: { id },
      data: { deletedAt: null },
      include: { items: { where: { deletedAt: null } } },
    });
  }

  // ── Items ────────────────────────────────────

  async addItem(signetId: bigint, dto: CreateSignetItemDto, ownerId: bigint): Promise<SignetItem> {
    await this.findById(signetId, ownerId);
    return this.prisma.signetItem.create({
      data: {
        signetId,
        entityType: dto.entityType,
        entityId: BigInt(dto.entityId),
      },
    });
  }

  async findItems(signetId: bigint, ownerId: bigint): Promise<SignetItem[]> {
    await this.findById(signetId, ownerId);
    // Exclude items the metadata-vacuum tombstoned (#110): their target entity
    // was hard-deleted, so the ref is dangling.
    return this.prisma.signetItem.findMany({
      where: { signetId, deletedAt: null },
      orderBy: { addedAt: 'desc' },
    });
  }

  async removeItem(signetId: bigint, itemId: bigint, ownerId: bigint): Promise<void> {
    await this.findById(signetId, ownerId);
    const item = await this.prisma.signetItem.findFirst({
      where: { id: itemId, signetId },
    });
    if (!item) {
      throw new NotFoundException(`SignetItem ${itemId} not found`);
    }
    await this.prisma.signetItem.delete({ where: { id: itemId } });
  }
}
