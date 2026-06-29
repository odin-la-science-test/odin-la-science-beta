import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { UserFavorite } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type { AddFavoriteDto } from './dto/add-favorite.dto';

@Injectable()
export class FavoritesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: bigint): Promise<UserFavorite[]> {
    // Exclude favorites the metadata-vacuum tombstoned (#110): their target
    // entity was hard-deleted, so the ref is dangling.
    return this.prisma.userFavorite.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async add(dto: AddFavoriteDto, userId: bigint): Promise<UserFavorite> {
    const existing = await this.prisma.userFavorite.findUnique({
      where: {
        userId_entityType_entityId: {
          userId,
          entityType: dto.entityType,
          entityId: BigInt(dto.entityId),
        },
      },
    });
    if (existing) {
      throw new ConflictException('This favorite already exists');
    }
    return this.prisma.userFavorite.create({
      data: {
        userId,
        entityType: dto.entityType,
        entityId: BigInt(dto.entityId),
      },
    });
  }

  async remove(entityType: string, entityId: number, userId: bigint): Promise<void> {
    const existing = await this.prisma.userFavorite.findUnique({
      where: {
        userId_entityType_entityId: {
          userId,
          entityType,
          entityId: BigInt(entityId),
        },
      },
    });
    if (!existing) {
      throw new NotFoundException('Favorite not found');
    }
    await this.prisma.userFavorite.delete({
      where: {
        userId_entityType_entityId: {
          userId,
          entityType,
          entityId: BigInt(entityId),
        },
      },
    });
  }
}
