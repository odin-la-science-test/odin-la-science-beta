import { Injectable, NotFoundException } from '@nestjs/common';
import type { Annotation, Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { CreateAnnotationDto } from './dto/create-annotation.dto';
import { UpdateAnnotationDto } from './dto/update-annotation.dto';

@Injectable()
export class AnnotationService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllByOwner(ownerId: bigint): Promise<Annotation[]> {
    return this.prisma.annotation.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPagedByOwner(
    ownerId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: Annotation[]; totalElements: number }> {
    const where: Prisma.AnnotationWhereInput = { ownerId, deletedAt: null };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.annotation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.annotation.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, ownerId: bigint): Promise<Annotation> {
    const entry = await this.prisma.annotation.findFirst({
      where: { id, ownerId, deletedAt: null },
    });
    if (!entry) {
      throw new NotFoundException(`Annotation ${id} not found`);
    }
    return entry;
  }

  async findByEntity(entityType: string, entityId: bigint, ownerId: bigint): Promise<Annotation[]> {
    return this.prisma.annotation.findMany({
      where: { entityType, entityId, ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateAnnotationDto, ownerId: bigint): Promise<Annotation> {
    return this.prisma.annotation.create({
      data: {
        entityType: dto.entityType,
        entityId: BigInt(dto.entityId),
        content: dto.content,
        color: dto.color ?? 'YELLOW',
        ownerId,
      },
    });
  }

  async update(id: bigint, dto: UpdateAnnotationDto, ownerId: bigint): Promise<Annotation> {
    await this.findById(id, ownerId);
    return this.prisma.annotation.update({
      where: { id },
      data: {
        content: dto.content,
        color: dto.color,
      },
    });
  }

  async delete(id: bigint, ownerId: bigint): Promise<void> {
    await this.findById(id, ownerId);
    await this.prisma.annotation.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: bigint, ownerId: bigint): Promise<Annotation> {
    const entry = await this.prisma.annotation.findFirst({
      where: { id, ownerId, deletedAt: { not: null } },
    });
    if (!entry) {
      throw new NotFoundException(`Annotation ${id} not found`);
    }
    return this.prisma.annotation.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async search(ownerId: bigint, query: string): Promise<Annotation[]> {
    const where = this.buildSearchWhere(ownerId, query);
    return this.prisma.annotation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async searchPaged(
    ownerId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: Annotation[]; totalElements: number }> {
    const where = this.buildSearchWhere(ownerId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.annotation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
      }),
      this.prisma.annotation.count({ where }),
    ]);
    return { content, totalElements };
  }

  private buildSearchWhere(ownerId: bigint, query: string): Prisma.AnnotationWhereInput {
    return {
      ownerId,
      deletedAt: null,
      OR: [
        { content: { contains: query, mode: 'insensitive' } },
        { entityType: { contains: query, mode: 'insensitive' } },
      ],
    };
  }
}
